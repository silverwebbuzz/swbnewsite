<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\Category;
use App\Models\Media;
use App\Models\Menu;
use App\Models\Post;
use App\Support\PhotoLibrary;
use App\Support\Uae\UaePageBuilder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class BlogPostsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        // The ecommerce post also belongs to this category from the old site.
        Category::query()->create(['scope' => 'post', 'name' => 'E-Commerce', 'slug' => 'e-commerce', 'path' => '/e-commerce/']);
    }

    public function test_posts_are_added_as_drafts_with_categories_and_photos(): void
    {
        $source = (new PhotoLibrary)->entries()['desk-calculator']['source'];
        Media::factory()->create(['legacy_url' => $source, 'path' => 'media/2026/12/desk.jpg', 'alt' => 'Desk']);

        $this->artisan('cms:blog-posts')->assertSuccessful();

        $this->assertSame(5, Post::query()->where('status', ContentStatus::Draft->value)->count());
        $this->getJson('/api/v1/content?path=/blog/uae-company-setup-cost/')->assertNotFound();

        $html = Post::query()->where('path', '/blog/uae-company-setup-cost/')->firstOrFail()->blocks[0]['data']['html'];
        $this->assertStringContainsString('src="/media/2026/12/desk.jpg"', $html);
        $this->assertStringNotContainsString('{{photo', $html);

        $shop = Post::query()->where('path', '/blog/start-ecommerce-business-uae/')->firstOrFail();
        $this->assertEqualsCanonicalizing(['e-commerce', 'uae-business-setup'], $shop->categories->pluck('slug')->all());
    }

    public function test_running_again_keeps_edits_and_publishes_only_when_asked(): void
    {
        $this->artisan('cms:blog-posts')->assertSuccessful();
        $path = '/blog/free-zone-or-mainland-uae/';
        Post::query()->where('path', $path)->firstOrFail()->update(['title' => 'Edited']);

        $this->artisan('cms:blog-posts', ['--only' => ['free-zone-or-mainland-uae'], '--publish' => true])->assertSuccessful();

        $this->assertSame(5, Post::query()->count());
        $this->assertSame(1, Post::query()->published()->count());
        $this->getJson('/api/v1/content?path='.$path)->assertOk()->assertJsonPath('data.title', 'Edited');
    }

    public function test_every_link_in_the_posts_goes_to_a_known_page(): void
    {
        $posts = glob(database_path('seeders/data/blog/*.html')) ?: [];
        $known = [...(new UaePageBuilder)->paths(), ...array_map(fn (string $f): string => '/blog/'.basename($f, '.html').'/', $posts),
            ...array_column(json_decode((string) file_get_contents(database_path('seeders/data/pages.json')), true), 'path')];

        foreach ($posts as $file) {
            preg_match_all('/href="([^"]+)"/', (string) file_get_contents($file), $links);
            $this->assertNotEmpty($links[1], $file);
            $this->assertSame([], array_values(array_diff($links[1], $known)), $file);
        }
    }

    public function test_menu_migration_adds_blog_once_and_keeps_other_labels(): void
    {
        $link = fn (string $label, string $href): array => ['label' => $label, 'href' => $href];
        $header = Menu::query()->create(['location' => 'header', 'name' => 'Header', 'items' => [
            [...$link('Resources', '/blogs/'), 'groups' => [['title' => 'Guides', 'links' => [$link('Insights and articles', '/blogs/')]]]],
            [...$link('Company', '/about-us/'), 'groups' => [['title' => 'About', 'links' => [$link('Case studies', '/case-study/'), $link('Team', '/team/')]]]],
        ]]);
        $footer = Menu::query()->create(['location' => 'footer', 'name' => 'Footer', 'items' => [['title' => 'Company', 'links' => [$link('Insights', '/blogs/')]]]]);

        $migration = require database_path('migrations/2027_01_01_000001_add_blog_to_menus.php');
        $migration->up();
        $migration->up();

        $items = $header->refresh()->items;
        $this->assertSame('Resources', $items[0]['label']);
        $this->assertSame('Blog', $items[0]['groups'][0]['links'][0]['label']);
        $this->assertSame(['Case studies', 'Blog', 'Team'], array_column($items[1]['groups'][0]['links'], 'label'));
        $this->assertSame('Blog', $footer->refresh()->items[0]['links'][0]['label']);
    }
}
