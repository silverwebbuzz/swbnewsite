<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Mail\LeadReceived;
use App\Models\Lead;
use App\Models\Media;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Setting;
use App\Support\ContentChecksum;
use App\Support\Uae\UaePageBuilder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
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
        $this->assertCount(77, $builder->paths());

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

    public function test_photos_from_the_library_are_placed_and_missing_ones_are_left_out(): void
    {
        $hero = Media::factory()->create(['path' => 'media/2026/12/cs-hero-dubai-night-f9ff0e.jpg']);
        $card = Media::factory()->create(['path' => 'media/2026/12/cs-free-zone-towers-7689ad.jpg']);

        $blocks = collect((new UaePageBuilder)->build('/uae/company-setup/')['blocks'])->keyBy('id');

        $this->assertSame($hero->id, $blocks['hero']['data']['background']);
        $this->assertSame($card->id, $blocks['points']['data']['items'][0]['image']);
        $this->assertArrayNotHasKey('image', $blocks['points']['data']['items'][1]);
        $this->assertArrayNotHasKey('background', $blocks['contact']['data']);
        $this->assertArrayNotHasKey('background', $blocks['free-zones']['data']);
    }

    public function test_photo_import_refuses_files_that_are_not_public_domain(): void
    {
        Http::fake(['commons.wikimedia.org/*' => Http::response(['query' => ['pages' => ['1' => ['imageinfo' => [[
            'thumburl' => 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/x.jpg/2400px-x.jpg',
            'extmetadata' => ['LicenseShortName' => ['value' => 'CC BY-SA 4.0']],
        ]]]]]])]);

        $this->artisan('cms:photos', ['--only' => ['dubai-dawn']])->assertFailed();
        $this->assertDatabaseCount('media', 0);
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

    public function test_the_calculator_brings_its_form_and_stores_the_answers_on_the_lead(): void
    {
        Mail::fake();
        config(['cms.altcha.enabled' => false]);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/cost-calculator/']])->assertSuccessful();

        $calculator = collect($this->getJson('/api/v1/content?path=/uae/cost-calculator/')->assertOk()->json('data.blocks'))->firstWhere('type', 'calculator')['data'];
        $this->assertSame('setup-estimate', $calculator['formKey']);
        $this->assertContains('business_activity', array_column($calculator['fields'], 'name'));

        $answers = [
            'business_activity' => $calculator['activities'][0]['label'],
            'setup_reason' => $calculator['reasons'][0],
            'owners' => '2',
            'setup_route' => $calculator['routes'][0]['label'],
            'office_type' => $calculator['offices'][0]['label'],
            'residence_visas' => '3',
        ];
        $this->postJson('/api/v1/forms/setup-estimate', ['name' => 'Asha Patel', 'email' => 'asha@example.com', 'service' => 'UAE company setup', ...$answers])->assertCreated();

        $lead = Lead::sole();
        $this->assertSame('UAE company setup', $lead->service);
        $this->assertEquals($answers, $lead->data);
        $html = (new LeadReceived($lead))->render();
        $this->assertStringContainsString('Business Activity', $html);
        $this->assertStringContainsString($answers['setup_reason'], $html);
    }

    public function test_the_golden_visa_check_brings_its_form_and_stores_the_result_on_the_lead(): void
    {
        Mail::fake();
        config(['cms.altcha.enabled' => false]);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/visas/golden/']])->assertSuccessful();

        $check = collect($this->getJson('/api/v1/content?path=/uae/visas/golden/')->assertOk()->json('data.blocks'))->firstWhere('type', 'eligibility')['data'];
        $this->assertSame('golden-visa-check', $check['formKey']);
        $this->assertCount(7, $check['routes']);

        foreach ($check['routes'] as $route) {
            foreach ($route['questions'] ?? [] as $question) {
                foreach ($question['options'] as $option) {
                    $this->assertContains($option['result'], ['yes', 'maybe', 'no']);
                    $this->assertTrue($option['result'] === 'yes' || filled($option['note'] ?? null), "No reason given for: {$option['label']}");
                }
            }
        }

        $answers = ['visa_route' => $check['routes'][0]['label'], 'check_result' => 'You may qualify', 'check_answers' => 'Who owns it? Only me'];
        $this->postJson('/api/v1/forms/golden-visa-check', ['name' => 'Asha Patel', 'email' => 'asha@example.com', 'service' => 'UAE golden visa', ...$answers])->assertCreated();
        $this->assertEquals($answers, Lead::sole()->data);
    }

    public function test_the_call_request_page_uses_its_own_form_and_stores_the_chosen_time(): void
    {
        Mail::fake();
        config(['cms.altcha.enabled' => false]);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/request-a-call/']])->assertSuccessful();

        $form = collect($this->getJson('/api/v1/content?path=/uae/request-a-call/')->assertOk()->json('data.blocks'))->firstWhere('type', 'contactForm')['data'];
        $this->assertSame('call-request', $form['formKey']);
        $this->assertNotEmpty($form['successMessage']);
        $this->assertContains('call_time', array_column($form['fields'], 'name'));

        $request = ['name' => 'Asha Patel', 'email' => 'asha@example.com', 'phone' => '+971 50 000 0000', 'service' => 'UAE company setup'];
        $answers = ['location' => 'Dubai', 'call_day' => 'Next week', 'call_time' => 'Morning'];
        $this->postJson('/api/v1/forms/call-request', [...$request, ...$answers, 'call_time' => 'Midnight'])->assertUnprocessable();
        $this->postJson('/api/v1/forms/call-request', [...$request, ...$answers])->assertCreated();
        $this->assertEquals($answers, Lead::sole()->data);
    }

    public function test_the_ecommerce_launch_page_uses_its_own_form_and_stores_the_answers(): void
    {
        Mail::fake();
        config(['cms.altcha.enabled' => false]);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/ecommerce-launch-package/']])->assertSuccessful();

        $blocks = collect($this->getJson('/api/v1/content?path=/uae/ecommerce-launch-package/')->assertOk()->json('data.blocks'));
        $this->assertSame('ecommerce-launch', $blocks->firstWhere('type', 'contactForm')['data']['formKey']);
        $this->assertCount(3, $blocks->firstWhere('type', 'pricingCards')['data']['plans']);

        $answers = ['products' => 'Handmade candles', 'customers' => 'Both', 'store_platform' => 'Shopify'];
        $request = ['name' => 'Asha Patel', 'email' => 'asha@example.com', 'service' => 'Ecommerce launch: starting from scratch', ...$answers];
        $this->postJson('/api/v1/forms/ecommerce-launch', [...$request, 'store_platform' => 'Unknown'])->assertUnprocessable();
        $this->postJson('/api/v1/forms/ecommerce-launch', $request)->assertCreated();
        $this->assertEquals($answers, Lead::sole()->data);
    }

    public function test_ecommerce_launch_link_is_added_to_the_menus_once(): void
    {
        $links = [['label' => 'Ecommerce licence', 'href' => '/uae/ecommerce-licence/'], ['label' => 'My link', 'href' => '/mine/']];
        Menu::query()->updateOrCreate(['location' => 'header'], ['name' => 'Header', 'items' => [['label' => 'Setup', 'href' => '/uae/', 'groups' => [['title' => 'Start here', 'links' => $links]]]]]);
        Menu::query()->updateOrCreate(['location' => 'footer'], ['name' => 'Footer', 'items' => [['title' => 'Setup', 'links' => [['label' => 'Setup packages', 'href' => '/uae/packages/']]]]]);

        $migration = require database_path('migrations/2026_12_31_130100_add_ecommerce_launch_link_to_menus.php');
        $migration->up();
        $migration->up();

        $header = Menu::query()->where('location', 'header')->sole()->items;
        $this->assertSame(['/uae/ecommerce-licence/', '/uae/ecommerce-launch-package/', '/mine/'], array_column($header[0]['groups'][0]['links'], 'href'));
        $footer = Menu::query()->where('location', 'footer')->sole()->items;
        $this->assertSame(['/uae/packages/', '/uae/ecommerce-launch-package/'], array_column($footer[0]['links'], 'href'));
    }

    public function test_menu_migration_adds_the_new_links_once_and_keeps_other_edits(): void
    {
        $links = [['label' => 'Payroll', 'href' => '/uae/payroll-wps/'], ['label' => 'My link', 'href' => '/mine/']];
        Menu::query()->updateOrCreate(['location' => 'header'], ['name' => 'Header', 'items' => [['label' => 'Tax', 'href' => '/uae/tax-accounting/', 'groups' => [['title' => 'Accounting', 'links' => $links]]]]]);
        Menu::query()->updateOrCreate(['location' => 'footer'], ['name' => 'Footer', 'items' => [['title' => 'Company', 'links' => [['label' => 'Contact us', 'href' => '/contact-us/']]]]]);

        $migration = require database_path('migrations/2026_12_31_110100_add_insurance_and_call_links_to_menus.php');
        $migration->up();
        $migration->up();

        $header = Menu::query()->where('location', 'header')->sole()->items;
        $this->assertSame(['/uae/payroll-wps/', '/uae/employee-insurance/', '/mine/'], array_column($header[0]['groups'][0]['links'], 'href'));
        $footer = Menu::query()->where('location', 'footer')->sole()->items;
        $this->assertSame(['/contact-us/', '/uae/request-a-call/'], array_column($footer[0]['links'], 'href'));
    }

    public function test_phone_numbers_are_removed_from_stored_content_and_unedited_pages_stay_refreshable(): void
    {
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/packages/']])->assertSuccessful();
        $page = Page::query()->where('path', '/uae/packages/')->sole();
        $blocks = $page->blocks;
        $last = array_key_last($blocks);
        $clean = $blocks[$last]['data']['aside'];
        $blocks[$last]['data']['aside'] = [['label' => 'India', 'value' => '+91 00', 'href' => 'tel:+9100'], ...$clean];
        $legacy = [...$page->legacy, 'checksum' => ContentChecksum::make([...$page->only(['title', 'excerpt', 'seo', 'kind']), 'blocks' => $blocks])];
        $page->update(['blocks' => $blocks, 'legacy' => $legacy]);

        $edited = Page::query()->create(['path' => '/mine/', 'title' => 'Mine', 'kind' => PageKind::Uae, 'status' => ContentStatus::Published, 'blocks' => [['id' => 'cta', 'type' => 'ctaBanner', 'data' => ['title' => 'Kept', 'ctas' => [['label' => 'WhatsApp us', 'href' => 'https://wa.me/9100', 'variant' => 'light', 'external' => true]]]]]]);
        Setting::query()->updateOrCreate(['key' => 'phones'], ['value' => [['label' => 'India']]]);
        $this->assertArrayHasKey('phones', Setting::allValues());

        (require database_path('migrations/2026_12_31_120000_remove_phone_numbers_from_content.php'))->up();

        $this->assertEquals($clean, $page->fresh()->blocks[$last]['data']['aside']);
        $this->artisan('cms:uae-pages', ['--only' => ['/uae/packages/'], '--refresh' => true, '-v' => true])->expectsOutputToContain('already up to date');
        $this->assertEquals(['title' => 'Kept', 'ctas' => [['label' => 'Email us', 'href' => 'mailto:info@silverwebbuzz.com', 'variant' => 'light']]], $edited->fresh()->blocks[0]['data']);
        $this->assertArrayNotHasKey('phones', Setting::allValues());
    }

    public function test_no_page_data_holds_a_phone_or_whatsapp_link(): void
    {
        $files = [...glob(database_path('seeders/data/*.json')), ...glob(database_path('seeders/data/*/*.json'))];
        $this->assertNotEmpty($files);

        foreach ($files as $file) {
            $this->assertDoesNotMatchRegularExpression('~"tel:|wa\.me/|\+91[ \d]{8,}~', (string) file_get_contents($file), $file);
        }
    }
}
