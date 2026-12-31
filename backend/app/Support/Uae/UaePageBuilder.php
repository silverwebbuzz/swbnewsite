<?php

namespace App\Support\Uae;

use App\Support\PhotoLibrary;
use Illuminate\Support\Str;
use JsonException;
use RuntimeException;

/**
 * Turns the UAE page specs in database/seeders/data/uae/*.json into page blocks.
 *
 * Every page follows the same pattern: hero (with the advisory and referral note), intro,
 * what is covered, optional extra blocks, steps, document checklist, comparison table,
 * FAQ, related services and the enquiry form. Sections a spec leaves out are skipped.
 * Shared wording (hero note, form consent, contact rows) lives in _defaults.json.
 *
 * Photos are named keys from photos.json (see PhotoLibrary): "photos": {"hero", "form"} on the spec,
 * "photo" on the intro, a section or the checklist, "photos" (one per card) on the points, and
 * "photo:key" strings anywhere inside an extra block's data. A photo not yet imported is left out.
 */
class UaePageBuilder
{
    /** @var array<string, array<string, mixed>> */
    private array $specs = [];

    /** @var array<string, mixed> */
    private array $defaults;

    private PhotoLibrary $photos;

    /**
     * @throws JsonException
     */
    public function __construct(?string $directory = null, ?PhotoLibrary $photos = null)
    {
        $this->photos = $photos ?? new PhotoLibrary;
        $directory ??= database_path('seeders/data/uae');
        $this->defaults = self::readJson($directory.'/_defaults.json');

        foreach (glob($directory.'/*.json') ?: [] as $file) {
            if (str_starts_with(basename($file), '_')) {
                continue;
            }

            foreach (self::readJson($file) as $spec) {
                if (isset($this->specs[$spec['path']])) {
                    throw new RuntimeException("UAE page {$spec['path']} is defined twice.");
                }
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
     * The attributes of one page, ready to save on a Page record.
     *
     * @return array{title: string, excerpt: string, seo: array<string, string>, blocks: list<array<string, mixed>>}
     */
    public function build(string $path): array
    {
        $spec = $this->specs[$path] ?? throw new RuntimeException("No UAE page spec for {$path}.");
        $formAnchor = $spec['form']['anchor'] ?? 'contact';

        $middle = array_values(array_filter([
            ...$this->extra($spec, 'start'),
            $this->intro($spec),
            ...$this->sections($spec, 'intro'),
            $this->points($spec),
            ...$this->extra($spec, 'middle'),
            ...$this->sections($spec, 'middle'),
            $this->steps($spec),
            $this->checklist($spec),
            $this->table($spec),
            ...$this->extra($spec, 'end'),
            ...$this->sections($spec, 'end'),
            $this->faq($spec),
            $this->related($spec),
        ]));

        $tones = ['light', 'muted'];
        foreach ($middle as $index => $block) {
            $middle[$index]['settings'] = array_filter([
                'tone' => $tones[$index % 2],
                'numbered' => true,
                ...$block['settings'] ?? [],
            ], fn (mixed $value): bool => $value !== null && $value !== '');
        }

        $blocks = [$this->hero($spec, $formAnchor), ...$middle, $this->form($spec, $formAnchor)];

        foreach ($blocks as $index => $block) {
            $blocks[$index]['id'] = $block['id'] ?? $block['type'].'-'.$index;
        }

        return [
            'title' => $spec['title'],
            'excerpt' => $spec['summary'],
            'seo' => [
                'title' => $spec['seo']['title'] ?? $spec['title'],
                'description' => $spec['seo']['description'],
            ],
            'blocks' => array_map(fn (array $block): array => array_intersect_key($block, array_flip(['id', 'type', 'data', 'settings'])), $blocks),
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>
     */
    private function hero(array $spec, string $formAnchor): array
    {
        $secondary = $spec['secondaryCta'] ?? $this->defaults['secondaryCta'];

        return [
            'id' => 'hero',
            'type' => 'hero',
            'settings' => ['tone' => 'dark', 'eyebrow' => $spec['eyebrow']],
            'data' => array_filter([
                'title' => $spec['heading'] ?? $spec['title'],
                'lead' => $spec['lead'],
                'breadcrumbs' => $this->breadcrumbs($spec),
                'ctas' => [
                    ['label' => $spec['primaryCta'] ?? $this->defaults['primaryCta'], 'href' => '#'.$formAnchor, 'variant' => 'light'],
                    [...$secondary, 'variant' => 'outline-light'],
                ],
                'note' => $this->defaults['heroNote'],
                'background' => $this->photos->id($spec['photos']['hero'] ?? null),
            ]),
        ];
    }

    /**
     * Home, the UAE hub, the parent page (if any) and this page.
     *
     * @param  array<string, mixed>  $spec
     * @return list<array{label: string, href?: string}>
     */
    private function breadcrumbs(array $spec): array
    {
        $hub = $this->defaults['hubPath'];
        $trail = [['label' => 'Home', 'href' => '/']];

        if ($spec['path'] !== $hub) {
            $trail[] = ['label' => $this->label($hub), 'href' => $hub];
        }

        $parent = $spec['parent'] ?? null;
        if ($parent && $parent !== $hub) {
            $trail[] = ['label' => $this->label($parent), 'href' => $parent];
        }

        $trail[] = ['label' => $spec['nav']];

        return $trail;
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function intro(array $spec): ?array
    {
        if (empty($spec['intro'])) {
            return null;
        }

        return [
            'id' => 'intro',
            'type' => 'richText',
            'settings' => ['eyebrow' => $spec['intro']['eyebrow'] ?? 'Overview', 'anchor' => $spec['intro']['anchor'] ?? null],
            'data' => $this->withImage(['title' => $spec['intro']['title'], 'html' => self::html($spec['intro']['body'])], $spec['intro']['photo'] ?? null),
        ];
    }

    /**
     * Guide sections: titled text blocks of paragraphs, lists, tables and <h3> sub-headings.
     * Each sits right after the overview unless it names another place: "at": "middle" (after the
     * cards and extra blocks) or "end" (after the comparison table).
     *
     * @param  array<string, mixed>  $spec
     * @return list<array<string, mixed>>
     */
    private function sections(array $spec, string $position): array
    {
        $sections = [];

        foreach ($spec['sections'] ?? [] as $index => $section) {
            if (($section['at'] ?? 'intro') !== $position) {
                continue;
            }

            $sections[] = [
                'id' => $section['anchor'] ?? 'section-'.($index + 1),
                'type' => 'richText',
                'settings' => ['eyebrow' => $section['eyebrow'] ?? null, 'anchor' => $section['anchor'] ?? null],
                'data' => $this->withImage(['title' => $section['title'], 'html' => self::html($section['body'])], $section['photo'] ?? null),
            ];
        }

        return $sections;
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function points(array $spec): ?array
    {
        if (empty($spec['points'])) {
            return null;
        }

        $points = $spec['points'];

        return [
            'id' => 'points',
            'type' => 'serviceGrid',
            'settings' => ['eyebrow' => $points['eyebrow'] ?? 'What we cover', 'anchor' => $points['anchor'] ?? null],
            'data' => array_filter([
                'title' => $points['title'],
                'intro' => $points['intro'] ?? null,
                'variant' => $points['variant'] ?? 'cards',
                'columns' => $points['columns'] ?? (count($points['items']) % 3 === 0 ? 3 : 2),
                'note' => $points['note'] ?? null,
                'items' => array_map(fn (array $item, int $index): array => array_filter([
                    'title' => $item[0],
                    'text' => $item[1] ?? null,
                    'icon' => $item[2] ?? null,
                    'href' => $item[3] ?? null,
                    'image' => $this->photos->id($points['photos'][$index] ?? null),
                ]), $points['items'], array_keys($points['items'])),
            ]),
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function steps(array $spec): ?array
    {
        if (empty($spec['steps'])) {
            return null;
        }

        return [
            'id' => 'steps',
            'type' => 'steps',
            'settings' => ['eyebrow' => $spec['steps']['eyebrow'] ?? 'How it works', 'anchor' => $spec['steps']['anchor'] ?? null],
            'data' => array_filter([
                'title' => $spec['steps']['title'],
                'intro' => $spec['steps']['intro'] ?? $this->defaults['stepsIntro'],
                'steps' => array_map(fn (array $step): array => ['title' => $step[0], 'text' => $step[1]], $spec['steps']['items']),
            ]),
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function checklist(array $spec): ?array
    {
        if (empty($spec['checklist'])) {
            return null;
        }

        $list = $spec['checklist'];

        return [
            'id' => 'checklist',
            'type' => 'richText',
            'settings' => ['eyebrow' => $list['eyebrow'] ?? 'Documents', 'anchor' => $list['anchor'] ?? null],
            'data' => $this->withImage([
                'title' => $list['title'],
                'html' => self::html([...$list['intro'] ?? [], $list['items'], ...$list['after'] ?? [$this->defaults['checklistNote']]]),
            ], $list['photo'] ?? null),
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function table(array $spec): ?array
    {
        if (empty($spec['table'])) {
            return null;
        }

        $table = $spec['table'];

        return [
            'id' => 'compare',
            'type' => 'comparisonTable',
            'settings' => ['eyebrow' => $table['eyebrow'] ?? 'Compare', 'anchor' => $table['anchor'] ?? null],
            'data' => array_filter([
                'title' => $table['title'],
                'intro' => $table['intro'] ?? null,
                'columns' => $table['columns'],
                'highlightColumn' => $table['highlightColumn'] ?? null,
                'rows' => array_map(fn (array $row): array => ['label' => $row[0], 'values' => array_slice($row, 1)], $table['rows']),
                'note' => $table['note'] ?? null,
            ], fn (mixed $value): bool => $value !== null),
        ];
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

        return [
            'id' => 'faq',
            'type' => 'faq',
            'settings' => ['eyebrow' => 'FAQ', 'anchor' => 'faq'],
            'data' => [
                'title' => $spec['faqTitle'] ?? 'Questions we are often asked.',
                'items' => array_map(fn (array $item): array => ['question' => $item[0], 'answer' => $item[1]], $spec['faq']),
            ],
        ];
    }

    /**
     * Links to the related UAE pages, titled from their own specs.
     *
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>|null
     */
    private function related(array $spec): ?array
    {
        if (empty($spec['related'])) {
            return null;
        }

        $items = array_map(function (string|array $related): array {
            if (is_array($related)) {
                return ['title' => $related[0], 'href' => $related[1], 'text' => $related[2] ?? null];
            }

            $target = $this->specs[$related] ?? throw new RuntimeException("Related page {$related} has no UAE spec.");

            return ['title' => $target['nav'], 'href' => $related, 'text' => $target['summary']];
        }, $spec['related']);

        return [
            'id' => 'related',
            'type' => 'serviceGrid',
            'settings' => ['eyebrow' => 'Related services'],
            'data' => [
                'title' => $spec['relatedTitle'] ?? 'Often arranged together.',
                'variant' => 'cards',
                'columns' => count($items) % 3 === 0 ? 3 : (count($items) >= 4 ? 4 : 2),
                'items' => array_map(fn (array $item): array => array_filter($item), $items),
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return list<array<string, mixed>>
     */
    private function extra(array $spec, string $position): array
    {
        $blocks = array_values(array_filter($spec['blocks'] ?? [], fn (array $block): bool => ($block['at'] ?? 'middle') === $position));

        return array_map(fn (array $block): array => [
            'id' => $block['id'] ?? null,
            'type' => $block['type'],
            'data' => $this->resolvePhotos($block['data']),
            'settings' => $block['settings'] ?? [],
        ], $blocks);
    }

    /**
     * @param  array<string, mixed>  $spec
     * @return array<string, mixed>
     */
    private function form(array $spec, string $anchor): array
    {
        $form = $spec['form'] ?? [];

        return [
            'id' => 'contact',
            'type' => 'contactForm',
            'settings' => ['tone' => 'dark', 'eyebrow' => $form['eyebrow'] ?? 'Free consultation', 'numbered' => true, 'anchor' => $anchor],
            'data' => $this->withImage(array_filter([
                'title' => $form['title'] ?? 'Talk to us about '.self::lowerFirstWord($spec['nav']).'.',
                'intro' => $form['intro'] ?? $this->defaults['formIntro'],
                'formKey' => $form['formKey'] ?? 'contact',
                'submitLabel' => $form['submitLabel'] ?? 'Send message',
                'successMessage' => $form['successMessage'] ?? null,
                'consent' => $this->defaults['consent'],
                'aside' => $this->defaults['aside'],
            ], fn (mixed $value): bool => $value !== null), $spec['photos']['form'] ?? null, 'background'),
        ];
    }

    /**
     * Adds the photo's media id under $key, or nothing when there is no photo.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function withImage(array $data, ?string $photo, string $key = 'image'): array
    {
        $id = $this->photos->id($photo);

        return $id === null ? $data : [...$data, $key => $id];
    }

    /**
     * Replaces "photo:key" strings with media ids; a photo not yet imported drops its key.
     *
     * @param  array<mixed>  $data
     * @return array<mixed>
     */
    private function resolvePhotos(array $data): array
    {
        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $data[$key] = $this->resolvePhotos($value);
            } elseif (is_string($value) && str_starts_with($value, 'photo:')) {
                $id = $this->photos->id(substr($value, 6));

                if ($id === null) {
                    unset($data[$key]);
                } else {
                    $data[$key] = $id;
                }
            }
        }

        return $data;
    }

    private function label(string $path): string
    {
        return $this->specs[$path]['nav'] ?? throw new RuntimeException("Breadcrumb page {$path} has no UAE spec.");
    }

    /**
     * Paragraph strings become <p>; a nested list becomes a <ul>. Strings may hold inline links.
     *
     * @param  list<string|list<string>>  $parts
     */
    /**
     * "VAT registration" and "IFZA" keep their capitals; "Company setup" becomes "company setup".
     */
    private static function lowerFirstWord(string $text): string
    {
        $firstWord = strtok($text, ' ') ?: $text;

        return preg_match('/^\p{Lu}{2}/u', $firstWord) === 1 ? $text : Str::lcfirst($text);
    }

    /**
     * Apostrophes are written as &#039;, as the admin's rich-text editor stores them, so saving an
     * unchanged page in the admin keeps it identical and future refreshes still apply.
     */
    private static function html(array $parts): string
    {
        return str_replace("'", '&#039;', implode("\n", array_map(fn (string|array $part): string => is_array($part)
            ? '<ul>'.implode('', array_map(fn (string $item): string => "<li>{$item}</li>", $part)).'</ul>'
            : (preg_match('/^<(h3|table|ol)[\s>]/', $part) === 1 ? $part : "<p>{$part}</p>"), $parts)));
    }

    /**
     * @return array<mixed>
     *
     * @throws JsonException
     */
    private static function readJson(string $file): array
    {
        return json_decode((string) file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
    }
}
