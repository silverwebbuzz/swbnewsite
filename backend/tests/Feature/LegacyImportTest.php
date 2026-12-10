<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Support\MediaVariants;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * cms:import-legacy against a tiny crawl written to a temp folder (same layout as scripts/output).
 */
class LegacyImportTest extends TestCase
{
    use RefreshDatabase;

    private const SITE = 'https://www.silverwebbuzz.com';

    private string $root;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->root = sys_get_temp_dir().'/swb-crawl-'.uniqid();
        $this->writeCrawl();
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->root);
        parent::tearDown();
    }

    public function test_blog_post_is_imported_clean_with_category_faq_and_media(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();

        $post = Post::query()->where('path', '/blog/hello-world/')->firstOrFail();
        $html = $post->blocks[0]['data']['html'];

        $this->assertSame('Hello World Title', $post->title);
        $this->assertSame(ContentStatus::Published, $post->status);
        $this->assertSame('Hello world | Old site', $post->seo['title']);
        $this->assertSame('Bhavik Koradiya', $post->legacy['author']);
        $this->assertSame(['/marketing/'], $post->categories->pluck('path')->all());

        // Theme furniture is gone, the article text stays.
        $this->assertStringContainsString('<h2>First section</h2>', $html);
        // h2 → h4 in the old markup becomes h2 → h3.
        $this->assertStringContainsString('<h3>Deep heading</h3>', $html);
        $this->assertStringNotContainsString('Share this article', $html);
        $this->assertStringNotContainsString('About Author', $html);
        $this->assertStringNotContainsString('Related Posts', $html);
        $this->assertStringNotContainsString('»', $html);

        // Links: old-site links become relative, links to removed pages are unwrapped.
        $this->assertStringContainsString('<a href="/blog/other-post/">other post</a>', $html);
        $this->assertStringNotContainsString('href="/old-landing/"', $html);
        $this->assertStringContainsString('<a href="/portfolio/Our-Portfolio.pdf">Portfolio</a>', $html);
        $this->assertStringContainsString('removed page', $html);

        // Images point at the media library's WebP copies.
        $this->assertMatchesRegularExpression('#<img src="/media/2024/12/inline-[0-9a-f]{6}\.w1200\.webp" srcset="#', $html);

        $this->assertSame('faq', $post->blocks[1]['type']);
        $this->assertSame('What is it?', $post->blocks[1]['data']['items'][0]['question']);
        $this->assertSame("It is a test.\n\n• One\n• Two", $post->blocks[1]['data']['items'][0]['answer']);

        $featured = $post->featuredMedia;
        $this->assertNotNull($featured);
        $this->assertSame(self::SITE.'/wp-content/uploads/2024/12/featured.png', $featured->legacy_url);
        $this->assertSame(MediaVariants::WIDTHS, $featured->variants);
        Storage::disk('public')->assertExists($featured->path);
        Storage::disk('public')->assertExists(MediaVariants::variantPath($featured->path, 768));
    }

    public function test_size_variants_and_duplicate_files_share_one_media_record(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();

        // featured.png is used as the featured image and as featured-1024x534.png inside the case study.
        $this->assertSame(1, Media::query()->where('legacy_url', self::SITE.'/wp-content/uploads/2024/12/featured.png')->count());
        $this->assertSame(2, Media::query()->count());
    }

    public function test_case_study_facts_technologies_and_taxonomies(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();

        $case = CaseStudy::query()->where('path', '/case-study/shop/')->firstOrFail();

        $this->assertSame('Shop Project', $case->title);
        $this->assertSame('Retail', $case->industry);
        $this->assertSame([['label' => 'Industry', 'value' => 'Retail'], ['label' => 'Team', 'value' => '3 Members']], $case->facts);
        $this->assertSame(['Laravel', 'Vue'], $case->technologies);
        $this->assertSame(['/categories/shopify/'], $case->categories->pluck('path')->all());
        $this->assertStringNotContainsString('Ready To Start', $case->blocks[0]['data']['html']);
        $this->assertSame('case_study', Category::query()->where('path', '/categories/shopify/')->value('scope'));
    }

    public function test_pages_arrive_as_drafts_and_listing_pages_are_built(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();

        $this->assertSame(ContentStatus::Draft, Page::query()->where('path', '/about-us/')->value('status'));

        $blogs = Page::query()->where('path', '/blogs/')->firstOrFail();
        $this->assertSame(ContentStatus::Published, $blogs->status);
        $this->assertSame('contentList', $blogs->blocks[1]['type']);
        $this->assertSame('post', $blogs->blocks[1]['data']['source']);
    }

    public function test_re_running_never_overwrites_and_refresh_skips_edited_records(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();
        $post = Post::query()->where('path', '/blog/hello-world/')->firstOrFail();
        $post->update(['title' => 'Edited in the admin']);

        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();
        $this->artisan('cms:import-legacy', ['--source' => $this->root, '--refresh' => true])->assertSuccessful();

        $this->assertSame('Edited in the admin', $post->fresh()->title);
        $this->assertSame(1, Post::query()->count());
    }

    public function test_refresh_updates_a_published_but_unedited_page_and_keeps_it_published(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root])->assertSuccessful();
        $page = Page::query()->where('path', '/about-us/')->firstOrFail();
        $page->update(['status' => ContentStatus::Published]);
        $page->forceFill(['blocks' => [['id' => 'x', 'type' => 'richText', 'data' => ['html' => '<p>old</p>'], 'settings' => []]]])->saveQuietly();
        $page->forceFill(['legacy' => [...$page->legacy, 'checksum' => md5('stale')]])->saveQuietly();

        // Edited (checksum no longer matches): left alone.
        $this->artisan('cms:import-legacy', ['--source' => $this->root, '--only' => ['pages'], '--refresh' => true])->assertSuccessful();
        $this->assertSame('<p>old</p>', $page->fresh()->blocks[0]['data']['html']);

        // Unedited apart from publishing: refreshed, still published.
        Page::query()->whereKey($page->id)->delete();
        $this->artisan('cms:import-legacy', ['--source' => $this->root, '--only' => ['pages']])->assertSuccessful();
        Page::query()->where('path', '/about-us/')->firstOrFail()->update(['status' => ContentStatus::Published]);
        $this->artisan('cms:import-legacy', ['--source' => $this->root, '--only' => ['pages'], '--refresh' => true])->assertSuccessful();

        $this->assertSame(ContentStatus::Published, Page::query()->where('path', '/about-us/')->value('status'));
        $this->assertSame(1, Page::query()->where('path', '/about-us/')->count());
    }

    public function test_dry_run_writes_nothing(): void
    {
        $this->artisan('cms:import-legacy', ['--source' => $this->root, '--dry-run' => true])->assertSuccessful();

        $this->assertSame(0, Post::query()->count());
        $this->assertSame(0, Media::query()->count());
    }

    private function writeCrawl(): void
    {
        File::ensureDirectoryExists($this->root.'/pages');
        File::ensureDirectoryExists($this->root.'/wp-rest');
        File::ensureDirectoryExists($this->root.'/media/wp-content/uploads/2024/12');

        $items = [];
        foreach (['featured' => [1200, 630], 'inline' => [800, 400]] as $name => [$w, $h]) {
            $image = imagecreatetruecolor($w, $h);
            imagefill($image, 0, 0, imagecolorallocate($image, $name === 'featured' ? 200 : 20, 40, 60));
            $local = "media/wp-content/uploads/2024/12/{$name}.png";
            imagepng($image, $this->root.'/'.$local);
            $items[] = ['url' => self::SITE."/wp-content/uploads/2024/12/{$name}.png", 'alt' => '', 'title' => ucfirst($name), 'caption' => '',
                'mimeType' => 'image/png', 'contentType' => 'image/png', 'localPath' => $local, 'variantOfOriginal' => null, 'ok' => true,
                'bytes' => filesize($this->root.'/'.$local), 'sha256' => hash_file('sha256', $this->root.'/'.$local), 'width' => $w, 'height' => $h];
        }
        $items[] = [...$items[0], 'url' => self::SITE.'/wp-content/uploads/2024/12/featured-1024x534.png', 'variantOfOriginal' => self::SITE.'/wp-content/uploads/2024/12/featured.png'];
        $this->writeJson('media/manifest.json', ['items' => $items]);

        $this->writeJson('content-plan.json', [
            ['url' => self::SITE.'/blog/hello-world/', 'type' => 'blog', 'decision' => 'keep-improve'],
            ['url' => self::SITE.'/case-study/shop/', 'type' => 'portfolio', 'decision' => 'keep-improve'],
            ['url' => self::SITE.'/about-us/', 'type' => 'page', 'decision' => 'keep-rewrite'],
            ['url' => self::SITE.'/blogs/', 'type' => 'page', 'decision' => 'keep-rewrite'],
            ['url' => self::SITE.'/marketing/', 'type' => 'category', 'decision' => 'keep (auto)'],
            ['url' => self::SITE.'/old-landing/', 'type' => 'landing', 'decision' => 'remove-410'],
        ]);

        $this->page('blog__hello-world', self::SITE.'/blog/hello-world/', 'Hello world | Old site', <<<'HTML'
            <!-- Breadcrumb -->
            <p><a href="https://www.silverwebbuzz.com/">Home</a> » <a href="https://www.silverwebbuzz.com/marketing/">Marketing</a> » Hello</p>
            <h1>Hello World Title</h1>
            <img src="https://www.silverwebbuzz.com/wp-content/uploads/2024/12/featured.png" alt="Featured">
            <h4>Share this article</h4>
            <p>Intro paragraph that is long enough to be used as an excerpt for the listing card on the new site.</p>
            <h2>First section</h2>
            <h4>Deep heading</h4>
            <p>See the <a href="https://www.silverwebbuzz.com/blog/other-post/" target="_blank">other post</a> and the <a href="https://www.silverwebbuzz.com/old-landing/">removed page</a>. <a href="https://www.silverwebbuzz.com/portfolio/Our-Portfolio.pdf">Portfolio</a></p>
            <img src="https://www.silverwebbuzz.com/wp-content/uploads/2024/12/inline.png" alt="Inline chart" width="800" height="400">
            <h2>Frequently Asked Questions</h2>
            <button> What is it? + </button>
            <p>It is a test.</p>
            <ul><li>One</li><li>Two</li></ul>
            <img src="https://www.silverwebbuzz.com/wp-content/uploads/2023/08/bhavik-sir.png" alt="Bhavik Koradiya">
            <h3>About Author</h3><p>Bio</p>
            <h2>Related Posts</h2><a href="https://www.silverwebbuzz.com/blog/x/"><h3>X</h3></a>
            HTML, ['og:image' => self::SITE.'/wp-content/uploads/2024/12/featured.png']);

        $this->page('case-study__shop', self::SITE.'/case-study/shop/', 'Shop - SilverWebBuzz', <<<'HTML'
            <h6>Shop Project</h6>
            <h3>A faster store for a retailer</h3>
            <img src="https://www.silverwebbuzz.com/wp-content/uploads/2024/12/featured-1024x534.png" width="1800" height="760" alt="">
            <h3>Industry</h3><p>Retail</p>
            <h3>Team</h3><p>3 Members</p>
            <h4>ABOUT THE PROJECT</h4>
            <h2>Project Overview</h2><p>We rebuilt the store.</p>
            <h2>Key Phases</h2><h3>Planning and Analysis</h3><ul><li>Research</li></ul>
            <h4>SEE WHAT WE SOLVED</h4>
            <h2>The Problem</h2><p>It was slow.</p>
            <h2>Technology Stack</h2><p>Built with care.</p><h3>Laravel</h3><h3>Vue</h3>
            <h2>Ready To Start Your Project</h2><p>Contact us.</p>
            HTML);

        $this->page('about-us', self::SITE.'/about-us/', 'About Us - SilverWebBuzz', '<h1>About us</h1><p>We build software for clients around the world, every single day.</p>');
        $this->page('blogs', self::SITE.'/blogs/', 'Blogs - SilverWebBuzz', '<h1>Featured Blogs</h1>');

        $this->writeJson('wp-rest/categories.json', [['id' => 9, 'count' => 1, 'name' => 'Marketing', 'slug' => 'marketing', 'link' => self::SITE.'/marketing/', 'description' => '', 'yoast_head_json' => []]]);
        $this->writeJson('wp-rest/case_study.json', [['id' => 5, 'link' => self::SITE.'/case-study/shop/', 'title' => ['rendered' => 'Shop'], 'featured_media' => 0, 'class_list' => ['categories-shopify']]]);
        $this->writeJson('wp-rest/tag-casestudy.json', []);
    }

    /**
     * @param  array<string, string>  $openGraph
     */
    private function page(string $file, string $url, string $title, string $html, array $openGraph = []): void
    {
        $this->writeJson("pages/{$file}.json", [
            'url' => $url, 'title' => $title, 'metaDescription' => null, 'metaRobots' => 'index, follow', 'openGraph' => $openGraph,
            'h1' => [], 'contentHtml' => $html, 'dates' => ['published' => '2024-12-12T09:52:14+00:00', 'modified' => '2025-07-03T10:28:29+00:00'],
            'wp' => ['id' => 1],
        ]);
    }

    private function writeJson(string $relative, array $data): void
    {
        File::put($this->root.'/'.$relative, json_encode($data));
    }
}
