<?php

namespace Database\Seeders;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Models\Form;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Setting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

/**
 * Loads the Phase 2 content (pages, settings, menus, contact form) from database/seeders/data.
 * Creates only what is missing, so it never overwrites edits made in the admin. Safe to re-run.
 */
class ContentSeeder extends Seeder
{
    /** robots.txt defaults (docs/requirements.md §3, owner decision 2026-12-09): block AI training crawlers. */
    private const AI_TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent', 'Bytespider', 'Amazonbot', 'cohere-training-data-crawler', 'Diffbot'];

    /** ...and allow AI search and user-triggered fetchers. */
    private const AI_SEARCH_BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'];

    public function run(): void
    {
        $site = $this->json('site.json');

        foreach ($site['settings'] as $key => $value) {
            Setting::query()->firstOrCreate(['key' => $key], ['value' => $value]);
        }

        Setting::query()->firstOrCreate(['key' => 'pricesPublishedOn'], ['value' => '2026-12-09']);
        Setting::query()->firstOrCreate(['key' => 'leadNotifyEmail'], ['value' => $site['settings']['email']]);
        Setting::query()->firstOrCreate(['key' => 'robotsAiBlocked'], ['value' => self::AI_TRAINING_BOTS]);
        Setting::query()->firstOrCreate(['key' => 'robotsAiAllowed'], ['value' => self::AI_SEARCH_BOTS]);
        Setting::query()->firstOrCreate(['key' => 'robotsDisallow'], ['value' => ['/design-system/']]);

        $menuNames = ['header' => 'Header (main menu)', 'footer' => 'Footer columns', 'legal' => 'Footer legal links'];
        foreach ($site['menus'] as $location => $items) {
            Menu::query()->firstOrCreate(['location' => $location], ['name' => $menuNames[$location] ?? $location, 'items' => $items]);
        }

        foreach ($this->json('pages.json') as $page) {
            $this->seedForms($page['blocks']);

            Page::query()->firstOrCreate(['path' => $page['path']], [
                'kind' => $this->kindFor($page['path']),
                'title' => $page['title'],
                'status' => ContentStatus::from($page['status'] ?? ContentStatus::Published->value),
                'published_at' => now(),
                'seo' => array_filter([
                    'title' => $page['seo']['title'] ?? null,
                    'description' => $page['seo']['description'] ?? null,
                    'noindex' => isset($page['seo']['robots']) && $page['seo']['robots']['index'] === false,
                ]),
                'show_in_sitemap' => ! (isset($page['seo']['robots']) && $page['seo']['robots']['index'] === false),
                'blocks' => array_map(fn (array $block): array => Arr::only($block, ['id', 'type', 'data', 'settings']), $page['blocks']),
            ]);
        }
    }

    /**
     * Each contactForm block's fields become a Form definition the API validates against.
     *
     * @param  list<array<string, mixed>>  $blocks
     */
    private function seedForms(array $blocks): void
    {
        foreach ($blocks as $block) {
            if ($block['type'] === 'contactForm') {
                Form::query()->firstOrCreate(['key' => $block['data']['formKey']], [
                    'name' => str($block['data']['formKey'])->headline()->append(' form')->toString(),
                    'fields' => $block['data']['fields'],
                    'is_active' => true,
                ]);
            }
        }
    }

    private function kindFor(string $path): PageKind
    {
        return match (true) {
            str_starts_with($path, '/services/') => PageKind::Service,
            str_starts_with($path, '/hire-') => PageKind::Hire,
            str_starts_with($path, '/uae/') => PageKind::Uae,
            $path === '/privacy-policy/' => PageKind::Legal,
            default => PageKind::Page,
        };
    }

    /**
     * @return array<mixed>
     */
    private function json(string $file): array
    {
        return json_decode((string) file_get_contents(database_path('seeders/data/'.$file)), true, flags: JSON_THROW_ON_ERROR);
    }
}
