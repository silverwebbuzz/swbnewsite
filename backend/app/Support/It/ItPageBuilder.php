<?php

namespace App\Support\It;

use App\Support\PhotoLibrary;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Turns an IT service spec (database/seeders/data/it/*.json) into page attributes and blocks,
 * in the same layout as the hand-built Shopify page: hero, overview, offer, guide sections,
 * process, technology, portfolio, hiring plans, testimonials, FAQ, related services and a call to action.
 *
 * Shared pieces (testimonials, hiring plans, portfolio items, stats, call to action) live in _defaults.json,
 * so a fact the owner gave once (a rate, a trial, a client quote) is written in one place.
 *
 * Photos are named keys from photos.json (see PhotoLibrary): "photos": {"hero"} on the spec, "photo" on the
 * overview, a section or "why", and "photos" (one per card) on the offer. A photo not yet imported is left out.
 */
class ItPageBuilder
{
    /** @var array<string, array<string, mixed>> */
    private array $specs = [];

    /** @var array<string, mixed> */
    private array $defaults;

    private PhotoLibrary $photos;

    public function __construct(?string $directory = null, ?PhotoLibrary $photos = null)
    {
        $this->photos = $photos ?? new PhotoLibrary;
        $directory ??= database_path('seeders/data/it');
        $this->defaults = $this->read($directory.'/_defaults.json');

        foreach (glob($directory.'/*.json') ?: [] as $file) {
            if (basename($file) === '_defaults.json') {
                continue;
            }
            foreach ($this->read($file) as $spec) {
                $this->specs[$spec['path']] = $spec;
            }
        }
    }

    /**
     * @return list<string>
     */
    public function paths(): array
    {
        return array_keys($this->specs);
    }

    /**
     * @param  array<string, mixed>  $current  the page's current title and seo, kept when the spec leaves them out
     * @return array{title: string, seo: array<string, mixed>, blocks: list<array<string, mixed>>}
     */
    public function build(string $path, array $current = []): array
    {
        $spec = $this->specs[$path] ?? throw new RuntimeException("No IT page spec for {$path}");
        $title = $spec['title'] ?? $current['title'] ?? throw new RuntimeException("No title for {$path}");

        $blocks = array_values(array_filter([
            $this->hero($spec, $title),
            $this->overview($spec),
            $this->offer($spec),
            ...$this->sections($spec, 'middle'),
            $this->why($spec),
            $this->process($spec),
            $this->tech($spec),
            ...$this->sections($spec, 'end'),
            $this->portfolio($spec),
            $this->pricing($spec),
            $this->testimonials($spec),
            $this->faq($spec),
            $this->related($spec),
            $this->cta($spec),
        ]));

        foreach (array_count_values(array_column($blocks, 'id')) as $id => $count) {
            if ($count > 1) {
                throw new RuntimeException("Duplicate block id '{$id}' on {$path}");
            }
        }

        return [
            'title' => $title,
            'seo' => $spec['seo'] ?? $current['seo'] ?? [],
            'blocks' => $this->numbered($blocks),
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>
     */
    private function hero(array $spec, string $title): array
    {
        $hero = $spec['hero'] ?? [];
        $stats = $hero['stats'] ?? null;
        if (is_string($stats)) {
            $stats = $this->defaults['stats'][$stats] ?? throw new RuntimeException("Unknown stats set '{$stats}'");
        }

        $media = null;
        if (! empty($hero['showcase'])) {
            $media = ['kind' => 'showcase', 'images' => array_map(fn (string $key): array => $this->work($key)['desktop'], $hero['showcase'])];
        }

        return $this->block('hero', 'hero', ['tone' => 'dark', 'eyebrow' => $hero['eyebrow'] ?? null], [
            'breadcrumbs' => $this->breadcrumbs($spec, $title),
            'title' => $title,
            'lead' => $hero['lead'] ?? null,
            'ctas' => $hero['ctas'] ?? $this->defaults['heroCtas'][$spec['ctaSet'] ?? $this->group($spec['path'])],
            'stats' => $stats ? array_map(fn (array $s): array => ['value' => $s[0], 'label' => $s[1]], $stats) : null,
            'media' => $media,
            'background' => $this->photos->id($spec['photos']['hero'] ?? null),
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return list<array<string, string>>
     */
    private function breadcrumbs(array $spec, string $title): array
    {
        $crumbs = [['label' => 'Home', 'href' => '/']];
        $parent = $this->defaults['parents'][$this->group($spec['path'])] ?? null;
        if ($parent && $parent['href'] !== $spec['path']) {
            $crumbs[] = $parent;
        }
        $crumbs[] = ['label' => $spec['breadcrumb'] ?? $title];

        return $crumbs;
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function overview(array $spec): ?array
    {
        if (empty($spec['overview'])) {
            return null;
        }

        return $this->block('overview', 'richText', ['eyebrow' => $spec['overview']['eyebrow'] ?? 'Overview'], $this->withImage([
            'title' => $spec['overview']['title'],
            'html' => self::html($spec['overview']['body']),
        ], $spec['overview']['photo'] ?? null));
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function offer(array $spec): ?array
    {
        if (empty($spec['offer'])) {
            return null;
        }
        $offer = $spec['offer'];

        return $this->block('offer', 'serviceGrid', ['tone' => 'muted', 'eyebrow' => $offer['eyebrow'] ?? 'What we offer'], [
            'title' => $offer['title'],
            'intro' => $offer['intro'] ?? null,
            'variant' => 'cards',
            'columns' => $offer['columns'] ?? 3,
            'items' => array_map(fn (array $item, int $index): array => array_filter([
                'title' => $item[0],
                'text' => $item[1],
                'icon' => $item[2] ?? null,
                'href' => $item[3] ?? null,
                'image' => $this->photos->id($offer['photos'][$index] ?? null),
            ]), $offer['items'], array_keys($offer['items'])),
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return list<array<string, mixed>>
     */
    private function sections(array $spec, string $position): array
    {
        $blocks = [];
        foreach ($spec['sections'] ?? [] as $index => $section) {
            if (($section['at'] ?? 'middle') !== $position) {
                continue;
            }
            $blocks[] = $this->block($section['anchor'] ?? 'section-'.($index + 1), 'richText', [
                'eyebrow' => $section['eyebrow'] ?? null,
                'tone' => $section['tone'] ?? null,
                'anchor' => $section['anchor'] ?? null,
            ], $this->withImage([
                'title' => $section['title'],
                'html' => self::html($section['body']),
            ], $section['photo'] ?? null));
        }

        return $blocks;
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function why(array $spec): ?array
    {
        if (empty($spec['why'])) {
            return null;
        }
        $why = $spec['why'];
        $settings = ['eyebrow' => $why['eyebrow'] ?? 'Why Silver WebBuzz'];

        if (empty($why['image'])) {
            $body = [...$why['body'], ...(empty($why['bullets']) ? [] : [$why['bullets']])];

            return $this->block('why', 'richText', $settings, $this->withImage(['title' => $why['title'], 'html' => self::html($body)], $why['photo'] ?? null));
        }

        return $this->block('why', 'imageText', $settings, [
            'title' => $why['title'],
            'body' => $why['body'],
            'bullets' => $why['bullets'] ?? null,
            'image' => $this->work($why['image'])['desktop'],
            'ctas' => $why['ctas'] ?? null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function process(array $spec): ?array
    {
        $process = $spec['process'] ?? null;
        if (is_string($process)) {
            $process = $this->defaults['processes'][$process] ?? throw new RuntimeException("Unknown process '{$process}'");
        }
        if (! $process) {
            return null;
        }

        return $this->block('process', 'steps', ['tone' => 'muted', 'eyebrow' => $process['eyebrow'] ?? 'Our process'], [
            'title' => $process['title'],
            'intro' => $process['intro'] ?? null,
            'steps' => array_map(fn (array $step): array => ['title' => $step[0], 'text' => $step[1]], $process['steps']),
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function tech(array $spec): ?array
    {
        if (empty($spec['tech'])) {
            return null;
        }
        $tech = $spec['tech'];

        return $this->block('stack', 'serviceGrid', ['eyebrow' => $tech['eyebrow'] ?? 'Technology'], [
            'title' => $tech['title'],
            'intro' => $tech['intro'] ?? null,
            'variant' => 'tiles',
            'groups' => array_map(fn (array $group): array => [
                'title' => $group['title'],
                'unit' => 'technologies',
                'items' => array_map(fn (string $name): array => ['title' => $name], $group['items']),
            ], $tech['groups']),
            'items' => [],
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function portfolio(array $spec): ?array
    {
        if (empty($spec['portfolio'])) {
            return null;
        }
        $portfolio = $spec['portfolio'];

        return $this->block('work', 'portfolioGrid', ['tone' => 'light', 'eyebrow' => $portfolio['eyebrow'] ?? 'Our work'], [
            'title' => $portfolio['title'] ?? 'Selected projects.',
            'intro' => $portfolio['intro'] ?? null,
            'items' => array_map(fn (string $key): array => $this->work($key), $portfolio['items']),
            'cta' => ['label' => 'View full portfolio', 'href' => '/portfolio/'],
        ]);
    }

    /**
     * Hiring plans ("hire": true, or a technology name) or a page's own price cards ("pricing").
     *
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function pricing(array $spec): ?array
    {
        if (! empty($spec['pricing'])) {
            return $this->block('pricing', 'pricingCards', ['eyebrow' => $spec['pricing']['eyebrow'] ?? 'Packages', 'anchor' => 'pricing'], array_diff_key($spec['pricing'], ['eyebrow' => true]));
        }
        if (empty($spec['hire'])) {
            return null;
        }

        $role = is_string($spec['hire']) ? $spec['hire'] : 'developer';
        $plans = json_decode(str_replace('{role}', $role, (string) json_encode($this->defaults['hire'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)), true);

        return $this->block('hire', 'pricingCards', ['eyebrow' => 'Hiring models', 'anchor' => 'hire'], $plans);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function testimonials(array $spec): ?array
    {
        if (($spec['testimonials'] ?? true) === false) {
            return null;
        }

        return $this->block('testimonials', 'testimonials', ['tone' => 'light', 'eyebrow' => 'Client feedback'], $this->defaults['testimonials']);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function faq(array $spec): ?array
    {
        if (empty($spec['faq'])) {
            return null;
        }

        return $this->block('faq', 'faq', ['tone' => 'muted', 'eyebrow' => 'FAQ'], [
            'title' => $spec['faqTitle'] ?? 'Frequently asked questions.',
            'items' => array_map(fn (array $qa): array => ['question' => $qa[0], 'answer' => str_replace("'", '&#039;', $qa[1])], $spec['faq']),
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function related(array $spec): ?array
    {
        if (empty($spec['related'])) {
            return null;
        }

        return $this->block('related', 'serviceGrid', ['eyebrow' => 'Related services'], [
            'title' => $spec['relatedTitle'] ?? 'You may also need.',
            'variant' => 'cards',
            'columns' => 3,
            'items' => array_map(fn (array $item): array => array_filter([
                'title' => $item[0],
                'href' => $item[1],
                'text' => $item[2] ?? null,
                'icon' => $item[3] ?? 'arrow-up-right',
            ]), $spec['related']),
        ]);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>
     */
    private function cta(array $spec): array
    {
        $cta = [...$this->defaults['cta'], ...($spec['cta'] ?? [])];

        return $this->block('cta', 'ctaBanner', ['eyebrow' => 'Interested? Let’s talk'], $cta);
    }

    /**
     * Adds the photo's media id as the block's image, or nothing when there is no photo.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withImage(array $data, ?string $photo): array
    {
        $id = $this->photos->id($photo);

        return $id === null ? $data : [...$data, 'image' => $id];
    }

    /**
     * @return array<string, mixed>
     */
    private function work(string $key): array
    {
        return $this->defaults['work'][$key] ?? throw new RuntimeException("Unknown portfolio item '{$key}'");
    }

    private function group(string $path): string
    {
        return match (true) {
            str_starts_with($path, '/hire-') => 'hire',
            str_ends_with($path, '-applications/') || $path === '/enterprise-application/' => 'apps',
            str_ends_with($path, '-packages/') => 'packages',
            default => 'services',
        };
    }

    /**
     * Content blocks after the hero are numbered in the page's section index, as on the Shopify page.
     *
     * @param  list<array<string, mixed>>  $blocks
     * @return list<array<string, mixed>>
     */
    private function numbered(array $blocks): array
    {
        return array_map(function (array $block): array {
            if (! in_array($block['type'], ['hero', 'ctaBanner'], true)) {
                $block['settings']['numbered'] = true;
            }

            return $block;
        }, $blocks);
    }

    /**
     * @param  array<string, mixed>  $settings
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function block(string $id, string $type, array $settings, array $data): array
    {
        return [
            'id' => $id,
            'type' => $type,
            'settings' => array_filter($settings, fn (mixed $value): bool => $value !== null),
            'data' => array_filter($data, fn (mixed $value): bool => $value !== null),
        ];
    }

    /**
     * Same conventions as the UAE builder, so an unchanged save in the admin keeps the page identical:
     * strings become paragraphs, arrays become lists, raw <h3>, <table> or <ol> pass through.
     *
     * @param  list<string|list<string>>  $parts
     */
    public static function html(array $parts): string
    {
        return str_replace("'", '&#039;', implode("\n", array_map(fn (string|array $part): string => is_array($part)
            ? '<ul>'.implode('', array_map(fn (string $item): string => "<li>{$item}</li>", $part)).'</ul>'
            : (preg_match('/^<(h3|table|ol)[\s>]/', $part) === 1 ? $part : "<p>{$part}</p>"), $parts)));
    }

    /**
     * @return array<mixed>
     */
    private function read(string $file): array
    {
        if (! is_file($file)) {
            throw new RuntimeException("Missing {$file}");
        }

        return json_decode((string) file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
    }

    public static function slug(string $text): string
    {
        return Str::slug($text);
    }
}
