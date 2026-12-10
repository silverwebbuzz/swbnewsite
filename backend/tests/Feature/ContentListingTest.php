<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\Author;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContentListingTest extends TestCase
{
    use RefreshDatabase;

    public function test_listing_page_paginates_published_posts_newest_first(): void
    {
        $this->listingPage();
        Post::factory()->count(5)->sequence(fn ($s) => ['path' => "/blog/p{$s->index}/", 'published_at' => now()->subDays(10 - $s->index)])->create();
        Post::factory()->create(['path' => '/blog/draft/', 'status' => ContentStatus::Draft]);

        $this->getJson('/api/v1/content?path=/blogs/')
            ->assertOk()
            ->assertJsonPath('data.blocks.0.type', 'contentList')
            ->assertJsonPath('data.blocks.0.data.pagination', ['page' => 1, 'lastPage' => 3, 'total' => 5])
            ->assertJsonPath('data.blocks.0.data.items.0.href', '/blog/p4/')
            ->assertJsonCount(2, 'data.blocks.0.data.items');

        $this->getJson('/api/v1/content?path=/blogs/page/3/')
            ->assertOk()
            ->assertJsonPath('data.path', '/blogs/')
            ->assertJsonPath('data.blocks.0.data.items.0.href', '/blog/p0/');

        $this->getJson('/api/v1/content?path=/blogs/page/4/')->assertNotFound();
        $this->getJson('/api/v1/content?path=/blog/p1/page/2/')->assertNotFound();
    }

    public function test_category_archive_lists_its_posts_and_is_in_paths_only_when_not_empty(): void
    {
        $marketing = Category::factory()->create(['name' => 'Marketing', 'slug' => 'marketing', 'path' => '/marketing/']);
        Category::factory()->create(['name' => 'Empty', 'slug' => 'empty', 'path' => '/empty/']);
        $post = Post::factory()->create(['path' => '/blog/aeo/']);
        $post->categories()->attach($marketing);
        Post::factory()->create(['path' => '/blog/other/']);

        $this->getJson('/api/v1/content?path=/marketing/')
            ->assertOk()
            ->assertJsonPath('data.type', 'archive')
            ->assertJsonPath('data.title', 'Marketing')
            ->assertJsonPath('data.blocks.0.type', 'hero')
            ->assertJsonPath('data.blocks.1.data.pagination.total', 1)
            ->assertJsonPath('data.blocks.1.data.items.0.label', 'Marketing');

        $this->getJson('/api/v1/content?path=/empty/')->assertNotFound();

        $paths = collect($this->getJson('/api/v1/paths')->json('data'));
        $this->assertTrue($paths->contains(['path' => '/marketing/', 'type' => 'archive']));
        $this->assertFalse($paths->contains('path', '/empty/'));
    }

    public function test_case_study_archive_uses_its_own_scope(): void
    {
        $shopify = Category::factory()->create(['scope' => 'case_study', 'name' => 'Shopify', 'slug' => 'shopify', 'path' => '/categories/shopify/']);
        Category::factory()->create(['scope' => 'post', 'name' => 'Shopify', 'slug' => 'shopify', 'path' => '/shopify/']);
        $case = CaseStudy::factory()->create(['path' => '/case-study/shop/', 'industry' => 'Retail']);
        $case->categories()->attach($shopify);

        $this->getJson('/api/v1/content?path=/categories/shopify/')
            ->assertOk()
            ->assertJsonPath('data.blocks.1.data.source', 'caseStudy')
            ->assertJsonPath('data.blocks.1.data.items.0.label', 'Retail');
    }

    public function test_article_has_meta_and_related_items(): void
    {
        $marketing = Category::factory()->create(['name' => 'Marketing', 'slug' => 'marketing', 'path' => '/marketing/']);
        $post = Post::factory()->create(['path' => '/blog/aeo/', 'reading_minutes' => 6, 'legacy' => ['author' => 'Bhavik Koradiya']]);
        $post->categories()->attach($marketing);
        $sibling = Post::factory()->create(['path' => '/blog/sibling/', 'published_at' => now()->subYear()]);
        $sibling->categories()->attach($marketing);
        Post::factory()->count(3)->sequence(fn ($s) => ['path' => "/blog/new{$s->index}/"])->create();

        $this->getJson('/api/v1/content?path=/blog/aeo/')
            ->assertOk()
            ->assertJsonPath('data.type', 'post')
            ->assertJsonPath('data.meta.readingMinutes', 6)
            ->assertJsonPath('data.meta.author', ['name' => 'Bhavik Koradiya'])
            ->assertJsonPath('data.meta.categories.0.path', '/marketing/')
            ->assertJsonCount(3, 'data.related')
            ->assertJsonPath('data.related.0.href', '/blog/sibling/');
    }

    public function test_author_profile_replaces_the_legacy_by_line(): void
    {
        $author = Author::factory()->create(['name' => 'Bhavik Koradiya', 'job_title' => 'Co-founder and CEO', 'bio' => 'Builds online stores.']);
        Post::factory()->create(['path' => '/blog/aeo/', 'author_profile_id' => $author->id, 'legacy' => ['author' => 'Someone else']]);

        $this->getJson('/api/v1/content?path=/blog/aeo/')
            ->assertOk()
            ->assertJsonPath('data.meta.author.name', 'Bhavik Koradiya')
            ->assertJsonPath('data.meta.author.jobTitle', 'Co-founder and CEO')
            ->assertJsonPath('data.meta.author.bio', 'Builds online stores.')
            ->assertJsonPath('data.meta.author.links.0.label', 'LinkedIn');
    }

    private function listingPage(): void
    {
        Page::factory()->create(['path' => '/blogs/', 'blocks' => [
            ['id' => 'list', 'type' => 'contentList', 'data' => ['source' => 'post', 'perPage' => 2], 'settings' => []],
        ]]);
    }
}
