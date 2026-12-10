<?php

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\Form;
use App\Models\Media;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Support\PreviewToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContentApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_published_page_is_returned_in_the_front_end_shape(): void
    {
        Page::factory()->create(['path' => '/about-us/', 'title' => 'About', 'seo' => ['title' => 'About us | SWB', 'description' => 'Who we are']]);

        $this->getJson('/api/v1/content?path=about-us')
            ->assertOk()
            ->assertJsonPath('data.type', 'page')
            ->assertJsonPath('data.path', '/about-us/')
            ->assertJsonPath('data.seo.title', 'About us | SWB')
            ->assertJsonPath('data.blocks.0.type', 'richText');
    }

    public function test_drafts_and_scheduled_pages_are_hidden(): void
    {
        Page::factory()->create(['path' => '/draft/', 'status' => ContentStatus::Draft]);
        Page::factory()->create(['path' => '/later/', 'published_at' => now()->addDay()]);

        $this->getJson('/api/v1/content?path=/draft/')->assertNotFound();
        $this->getJson('/api/v1/content?path=/later/')->assertNotFound();
        $this->getJson('/api/v1/paths')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_a_valid_preview_token_shows_a_draft_and_an_invalid_one_does_not(): void
    {
        Page::factory()->create(['path' => '/draft/', 'status' => ContentStatus::Draft]);

        $this->getJson('/api/v1/content?path=/draft/&preview='.PreviewToken::make('/draft/'))->assertOk();
        $this->getJson('/api/v1/content?path=/draft/&preview='.PreviewToken::make('/other/'))->assertNotFound();
        $this->getJson('/api/v1/content?path=/draft/&preview=123.abc')->assertNotFound();
    }

    public function test_paths_and_sitemap_list_live_content_and_sitemap_skips_noindex(): void
    {
        Page::factory()->create(['path' => '/']);
        Page::factory()->create(['path' => '/design-system/', 'seo' => ['noindex' => true]]);
        Post::factory()->create(['path' => '/blog/hello/']);

        $this->getJson('/api/v1/paths')->assertOk()->assertJsonCount(3, 'data')->assertJsonFragment(['path' => '/blog/hello/', 'type' => 'post']);
        $this->getJson('/api/v1/sitemap')->assertOk()->assertJsonCount(2, 'data')->assertJsonMissing(['path' => '/design-system/']);
    }

    public function test_site_endpoint_returns_settings_and_menus(): void
    {
        Setting::write('email', 'info@silverwebbuzz.com');
        Menu::factory()->create(['location' => 'header']);

        $this->getJson('/api/v1/site')->assertOk()
            ->assertJsonPath('data.settings.email', 'info@silverwebbuzz.com')
            ->assertJsonPath('data.menus.header.0.label', 'About');
    }

    public function test_blocks_are_hydrated_with_form_fields_images_prices_date_and_safe_html(): void
    {
        $form = Form::factory()->create(['key' => 'contact']);
        $media = Media::factory()->create(['path' => 'media/2026/12/office-abc123.webp', 'alt' => 'Office']);
        Setting::write('pricesPublishedOn', '2026-12-09');
        Page::factory()->create(['path' => '/x/', 'blocks' => [
            ['id' => 'f', 'type' => 'contactForm', 'data' => ['title' => 'Contact', 'formKey' => 'contact', 'submitLabel' => 'Send']],
            ['id' => 'i', 'type' => 'imageText', 'data' => ['title' => 'Us', 'body' => [], 'image' => $media->id]],
            ['id' => 'p', 'type' => 'pricingCards', 'data' => ['title' => 'Prices', 'plans' => [['name' => 'Basic', 'price' => '499', 'features' => [], 'cta' => ['label' => 'Go', 'href' => '#']]]]],
            ['id' => 'r', 'type' => 'richText', 'data' => ['html' => '<p>Hi</p><script>alert(1)</script>']],
        ]]);

        $response = $this->getJson('/api/v1/content?path=/x/')->assertOk();

        $response->assertJsonPath('data.blocks.0.data.fields', $form->fields)
            ->assertJsonPath('data.blocks.1.data.image.src', '/media/2026/12/office-abc123.webp')
            ->assertJsonPath('data.blocks.1.data.image.alt', 'Office')
            ->assertJsonPath('data.blocks.2.data.publishedOn', '2026-12-09');
        $this->assertStringNotContainsString('<script', $response->json('data.blocks.3.data.html'));
    }
}
