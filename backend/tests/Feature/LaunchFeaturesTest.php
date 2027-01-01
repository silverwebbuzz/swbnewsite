<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Filament\InitialsAvatarProvider;
use App\Jobs\PingIndexNow;
use App\Jobs\RevalidateFrontend;
use App\Models\NotFoundHit;
use App\Models\Page;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class LaunchFeaturesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        config(['cms.frontend_revalidate_secret' => 'test-secret']);
    }

    public function test_search_finds_published_content_and_ranks_title_matches_first(): void
    {
        Page::factory()->create(['kind' => PageKind::Uae, 'title' => 'UAE golden visa', 'path' => '/uae/visas/golden/']);
        Post::factory()->create(['title' => 'Planning a move', 'path' => '/blog/move/', 'seo' => ['title' => 'x', 'description' => 'How the golden visa helps families']]);
        Page::factory()->create(['title' => 'Golden visa draft', 'path' => '/draft/', 'status' => ContentStatus::Draft]);

        $this->getJson('/api/v1/search?q=golden%20visa')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.href', '/uae/visas/golden/')
            ->assertJsonPath('data.0.label', 'UAE service')
            ->assertJsonPath('data.1.label', 'Blog');

        $this->getJson('/api/v1/search?q=a')->assertUnprocessable();
    }

    public function test_not_found_log_counts_hits_and_needs_the_frontend_secret(): void
    {
        $this->postJson('/api/v1/not-found', ['path' => '/old-page/'])->assertForbidden();

        $headers = ['X-Revalidate-Secret' => 'test-secret'];
        $this->postJson('/api/v1/not-found', ['path' => '/old-page/', 'referrer' => 'https://example.com/'], $headers)->assertNoContent();
        $this->postJson('/api/v1/not-found', ['path' => '/old-page/'], $headers)->assertNoContent();
        $this->postJson('/api/v1/not-found', ['path' => 'no-slash'], $headers)->assertUnprocessable();

        $hit = NotFoundHit::query()->sole();
        $this->assertSame(2, $hit->hits);
        $this->assertSame('/old-page/', $hit->path);
    }

    public function test_publishing_pings_indexnow_only_when_a_key_is_set(): void
    {
        Page::factory()->create(['path' => '/no-key/']);
        Queue::assertNotPushed(PingIndexNow::class);

        config(['cms.indexnow.key' => 'abc123abc123abc123abc123abc123ab']);
        $page = Page::factory()->create(['path' => '/live/']);
        Page::factory()->create(['path' => '/draft-only/', 'status' => ContentStatus::Draft]);
        $page->update(['path' => '/moved/']);

        Queue::assertPushed(PingIndexNow::class, fn (PingIndexNow $job): bool => $job->paths === ['/live/']);
        Queue::assertPushed(PingIndexNow::class, fn (PingIndexNow $job): bool => $job->paths === ['/moved/', '/live/']);
        Queue::assertNotPushed(PingIndexNow::class, fn (PingIndexNow $job): bool => in_array('/draft-only/', $job->paths, true));

        $this->get('/indexnow.txt')->assertOk()->assertSee('abc123abc123abc123abc123abc123ab');
    }

    public function test_indexnow_job_sends_full_urls_with_the_key_location(): void
    {
        config(['cms.indexnow.key' => 'k3y', 'cms.indexnow.site_url' => 'https://www.silverwebbuzz.com']);
        Http::fake();

        (new PingIndexNow(['/uae/faq/']))->handle();

        Http::assertSent(fn ($request): bool => $request['host'] === 'www.silverwebbuzz.com'
            && $request['keyLocation'] === 'https://www.silverwebbuzz.com/indexnow.txt'
            && $request['urlList'] === ['https://www.silverwebbuzz.com/uae/faq/']);
    }

    public function test_sitemap_entries_carry_kind_and_images(): void
    {
        Page::factory()->create(['kind' => PageKind::Uae, 'path' => '/uae/x/', 'blocks' => [
            ['id' => 'a', 'type' => 'richText', 'data' => ['html' => '<p><img src="/media/2026/12/a.webp" alt="A"><img src="/media/logo.svg" alt=""></p>']],
        ]]);

        $entry = collect($this->getJson('/api/v1/sitemap')->assertOk()->json('data'))->firstWhere('path', '/uae/x/');
        $this->assertSame('uae', $entry['kind']);
        $this->assertSame(['/media/2026/12/a.webp'], $entry['images']);
    }

    public function test_admin_avatars_are_drawn_locally_without_a_third_party(): void
    {
        $avatar = (new InitialsAvatarProvider)->get(User::factory()->make(['name' => 'Bhavik Koradiya']));

        $this->assertStringStartsWith('data:image/svg+xml;base64,', $avatar);
        $this->assertStringContainsString('>BK</text>', base64_decode(substr($avatar, 26)));
    }

    public function test_scheduled_posts_refresh_the_site_when_their_time_comes(): void
    {
        // The live server's cache: unlike the array store it cannot give objects back.
        config(['cache.default' => 'database']);
        $this->travelTo(now()->startOfHour());
        $this->artisan('schedule:run')->assertSuccessful();

        $post = Post::factory()->create(['published_at' => now()->addSeconds(90)]);

        Queue::fake();
        $this->travel(1)->minutes();
        $this->artisan('schedule:run')->assertSuccessful();
        Queue::assertNotPushed(RevalidateFrontend::class);

        $this->travel(1)->minutes();
        $this->artisan('schedule:run')->assertSuccessful();
        Queue::assertPushed(RevalidateFrontend::class, fn (RevalidateFrontend $job): bool => in_array('page:'.$post->path, $job->tags, true));
    }
}
