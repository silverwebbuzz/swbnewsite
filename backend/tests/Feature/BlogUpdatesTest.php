<?php

namespace Tests\Feature;

use App\Console\Commands\UpdateBlogPosts;
use App\Enums\ContentStatus;
use App\Models\Post;
use App\Support\BlogContent;
use App\Support\PhotoLibrary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class BlogUpdatesTest extends TestCase
{
    use RefreshDatabase;

    private const PATH = '/blog/saas-ecommerce/';

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
    }

    public function test_only_untouched_posts_are_updated(): void
    {
        $post = $this->oldPost();
        $post->update(['title' => 'Edited in the admin']);

        $this->artisan('cms:blog-updates', ['--only' => ['saas-ecommerce']])->expectsOutputToContain('edited in the admin')->assertSuccessful();

        $this->assertSame('Edited in the admin', $post->refresh()->title);
        $this->assertStringContainsString('Old text', $post->blocks[0]['data']['html']);
    }

    public function test_update_keeps_old_pictures_and_other_settings(): void
    {
        $post = $this->oldPost();
        $this->expectContentOf($post);

        $this->artisan('cms:blog-updates', ['--only' => ['saas-ecommerce'], '--dry-run' => true])->assertSuccessful();
        $this->assertSame('Old title', $post->refresh()->title);

        $this->artisan('cms:blog-updates', ['--only' => ['saas-ecommerce']])->assertSuccessful();
        $post->refresh();
        $html = $post->blocks[0]['data']['html'];

        $this->assertNotSame('Old title', $post->title);
        $this->assertStringContainsString('<img src="/media/how-saas-ecommerce-works-1.webp" alt="How">', $html);
        $this->assertStringNotContainsString('{{', $html);
        $this->assertStringNotContainsString('Old text', $html);
        $this->assertSame('keep.jpg', $post->seo['og_image']);
        $this->assertSame('Questions', $post->blocks[1]['data']['title']);
        $this->assertCount(5, $post->blocks[1]['data']['items']);
        $this->assertSame('2025-09-01', $post->published_at->toDateString());

        $this->artisan('cms:blog-updates', ['--only' => ['saas-ecommerce']])->expectsOutputToContain('already up to date')->assertSuccessful();
    }

    public function test_post_is_left_alone_when_a_picture_is_missing(): void
    {
        $post = $this->oldPost('<p>Old text</p>');
        $this->expectContentOf($post);

        $this->artisan('cms:blog-updates', ['--only' => ['saas-ecommerce']])->assertFailed();

        $this->assertSame('Old title', $post->refresh()->title);
    }

    public function test_every_update_is_complete(): void
    {
        $updates = json_decode(File::get(BlogContent::path('updates.json')), true);
        $photos = (new PhotoLibrary)->entries();

        $this->assertCount(10, $updates);
        foreach ($updates as $update) {
            $html = File::get(BlogContent::path("updates/{$update['slug']}.html"));
            preg_match_all('/href="([^"]+)"/', $html, $links);
            preg_match_all('/\{\{photo:([^}]+)\}\}/', $html, $keys);

            $this->assertMatchesRegularExpression('/^[0-9a-f]{32}$/', $update['replaces'], $update['slug']);
            $this->assertLessThanOrEqual(60, mb_strlen($update['seo']['title']), $update['slug']);
            $this->assertLessThanOrEqual(155, mb_strlen($update['seo']['description']), $update['slug']);
            $this->assertNotEmpty($links[1], $update['slug']);
            $this->assertSame([], preg_grep('#^/([a-z0-9-]+/)+$#', $links[1], PREG_GREP_INVERT), $update['slug']);
            $this->assertSame([], array_diff($keys[1], array_keys($photos)), $update['slug']);
        }
    }

    private function oldPost(string $html = '<p>Old text</p><img src="/media/how-saas-ecommerce-works-1.webp" alt="How"><img src="/media/benefits-of-saas-based-1.webp" alt="Benefits"><img src="/media/how-to-choose-the-right-saas-1.webp" alt="Choose">'): Post
    {
        return Post::query()->create([
            'path' => self::PATH, 'title' => 'Old title', 'excerpt' => 'Old', 'status' => ContentStatus::Published,
            'published_at' => '2025-09-01', 'seo' => ['title' => 'Old', 'description' => 'Old', 'og_image' => 'keep.jpg'],
            'blocks' => [
                ['id' => 'a', 'type' => 'richText', 'data' => ['html' => $html], 'settings' => []],
                ['id' => 'b', 'type' => 'faq', 'data' => ['title' => 'Questions', 'items' => [['question' => 'Old?', 'answer' => 'Yes']]], 'settings' => []],
            ],
        ]);
    }

    /** Makes updates.json expect the content this post has now. */
    private function expectContentOf(Post $post): void
    {
        $file = BlogContent::path('updates.json');
        $updates = array_map(
            fn (array $update): array => [...$update, 'replaces' => UpdateBlogPosts::checksum($post->refresh()->only(['title', 'excerpt', 'seo', 'blocks']))],
            json_decode((string) file_get_contents($file), true),
        );
        File::partialMock()->shouldReceive('get')->with($file)->andReturn(json_encode($updates));
    }
}
