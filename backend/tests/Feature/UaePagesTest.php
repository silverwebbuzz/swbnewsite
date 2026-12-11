<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Models\Page;
use App\Models\Setting;
use App\Support\Uae\UaePageBuilder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class UaePagesTest extends TestCase
{
    use RefreshDatabase;

    private const DISCLAIMER = 'advisory and referral service';

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
    }

    public function test_every_linked_uae_page_has_a_spec_with_the_legal_note_and_a_form(): void
    {
        $builder = new UaePageBuilder;
        $this->assertCount(74, $builder->paths());

        foreach ($builder->paths() as $path) {
            $page = $builder->build($path);
            $types = array_column($page['blocks'], 'type');

            $this->assertSame('hero', $types[0], $path);
            $this->assertStringContainsString(self::DISCLAIMER, $page['blocks'][0]['data']['note'], $path);
            $this->assertSame('contactForm', end($types), $path);
            $this->assertNotEmpty($page['seo']['description'], $path);
            $this->assertSame(count($types), count(array_unique(array_column($page['blocks'], 'id'))), "{$path} has duplicate block ids");
        }
    }

    public function test_command_creates_published_pages_and_never_overwrites_edits(): void
    {
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/vat/registration/', '/uae/packages/']])->assertSuccessful();

        $page = Page::query()->where('path', '/uae/vat/registration/')->firstOrFail();
        $this->assertSame(PageKind::Uae, $page->kind);
        $this->assertSame(ContentStatus::Published, $page->status);
        $this->assertSame('uae-pages', $page->legacy['source']);

        $page->update(['title' => 'Edited by the owner']);
        Page::query()->where('path', '/uae/packages/')->update(['blocks' => json_encode([['id' => 'x', 'type' => 'richText', 'data' => ['html' => '<p>old</p>']]])]);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/vat/registration/'], '--refresh' => true])->assertSuccessful();
        $this->assertSame('Edited by the owner', $page->fresh()->title);

        Page::query()->where('path', '/uae/vat/registration/')->delete();
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/vat/registration/'], '--dry-run' => true])->assertSuccessful();
        $this->assertDatabaseMissing('pages', ['path' => '/uae/vat/registration/']);
    }

    public function test_guide_sections_are_placed_as_asked_and_acronyms_keep_their_capitals(): void
    {
        $blocks = collect((new UaePageBuilder)->build('/uae/company-setup/')['blocks']);
        $ids = $blocks->pluck('id')->all();

        $this->assertLessThan(array_search('points', $ids), array_search('why-uae', $ids));
        $this->assertGreaterThan(array_search('points', $ids), array_search('ownership', $ids));
        $this->assertGreaterThan(array_search('compare', $ids), array_search('mistakes', $ids));
        $this->assertStringContainsString('<ol>', $blocks->firstWhere('id', 'official-steps')['data']['html']);
        $this->assertStringContainsString('<table>', $blocks->firstWhere('id', 'costs')['data']['html']);

        $vat = collect((new UaePageBuilder)->build('/uae/vat/registration/')['blocks']);
        $this->assertSame('Talk to us about VAT registration.', $vat->firstWhere('type', 'contactForm')['data']['title']);
    }

    public function test_price_dates_appear_only_next_to_prices(): void
    {
        Setting::query()->updateOrCreate(['key' => 'pricesPublishedOn'], ['value' => '2026-12-09']);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/packages/', '/uae/cost-calculator/']])->assertSuccessful();

        $packages = collect($this->getJson('/api/v1/content?path=/uae/packages/')->assertOk()->json('data.blocks'))->firstWhere('type', 'pricingCards');
        $this->assertArrayNotHasKey('publishedOn', $packages['data']);

        $calculator = collect($this->getJson('/api/v1/content?path=/uae/cost-calculator/')->assertOk()->json('data.blocks'))->firstWhere('type', 'calculator');
        $this->assertArrayNotHasKey('publishedOn', $calculator['data']);

        $page = Page::query()->where('path', '/uae/cost-calculator/')->firstOrFail();
        $blocks = $page->blocks;
        foreach ($blocks as $index => $block) {
            if ($block['type'] === 'calculator') {
                $blocks[$index]['data']['lines'][0]['amount'] = 1000;
            }
        }
        $page->update(['blocks' => $blocks]);

        $calculator = collect($this->getJson('/api/v1/content?path=/uae/cost-calculator/')->json('data.blocks'))->firstWhere('type', 'calculator');
        $this->assertSame('2026-12-09', $calculator['data']['publishedOn']);
    }
}
