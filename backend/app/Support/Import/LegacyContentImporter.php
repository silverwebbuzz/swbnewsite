<?php

namespace App\Support\Import;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Models\Author;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Models\Tag;
use App\Support\Paths;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Imports the content the plan keeps (docs/content-plan.md) into the CMS.
 *
 * Safe to re-run: a record whose path already exists is never overwritten. With $refresh, a record
 * is re-imported only if nobody has edited it since its import (its content still matches the
 * checksum stored in legacy.checksum), so admin edits always win.
 *
 * Blog posts, Q&A and case studies are published (article-shaped, they read well as migrated).
 * Pages, services and packages arrive as drafts: their old page-builder layouts need the rewrite
 * the plan calls for, and the migrated text is the starting point for it.
 */
class LegacyContentImporter
{
    /** Old category whose URL is removed (410); its posts go to the kept category on the same subject. */
    private const CATEGORY_ALIASES = ['/mobile-app-development/' => '/mobile-development/'];

    /** Listing pages rebuilt on the new site: path => [content type, cards per page]. */
    private const LISTINGS = ['/blogs/' => 'post', '/case-study/' => 'caseStudy', '/qanda/' => 'question'];

    private const LEGAL_PATHS = ['/termsandconditions/', '/refundandcancellation/'];

    /**
     * Author profiles for the by-lines found on the old site. The bio is rewritten from the facts in
     * the old author box (role, experience, specialities); editors can change it under Content → Authors.
     */
    private const AUTHORS = [
        'Bhavik Koradiya' => [
            'slug' => 'bhavik-koradiya',
            'job_title' => 'Co-founder and CEO, Silver WebBuzz',
            'bio' => 'Bhavik Koradiya co-founded Silver WebBuzz and leads it as CEO. He has more than 18 years of hands-on experience building websites and online stores with open-source technology, with deep expertise in Magento, WordPress, OpenCart and custom PHP development.',
            'photo' => 'https://www.silverwebbuzz.com/wp-content/uploads/2023/08/bhavik-sir.png',
            'links' => [['label' => 'LinkedIn', 'url' => 'https://www.linkedin.com/in/bhavikkoradiya/']],
        ],
    ];

    /** @var array<string, list<string>> */
    public array $report = ['created' => [], 'refreshed' => [], 'skipped' => [], 'notes' => [], 'emptyArchives' => []];

    /** @var array<string, true>|null */
    private ?array $removed = null;

    public function __construct(
        private LegacySource $source,
        private LegacyMediaImporter $media,
        private LegacyHtmlCleaner $cleaner,
        private bool $dryRun = false,
        private bool $refresh = false,
    ) {}

    public function importTaxonomies(): void
    {
        $kept = array_map(fn (array $row): string => LegacySource::pathOf((string) $row['url']), $this->source->kept('category'));

        foreach ($this->source->rest('categories') as $term) {
            $path = LegacySource::pathOf((string) $term['link']);
            if (! in_array($path, $kept, true) || (int) $term['count'] === 0) {
                continue;
            }
            $this->saveTerm(Category::class, 'post', $term, $path);
        }

        // Case-study categories have no REST export: read them from the case studies' CSS classes.
        $slugs = collect($this->source->rest('case_study'))->flatMap(fn (array $cs): array => $cs['class_list'] ?? [])
            ->filter(fn (string $class): bool => str_starts_with($class, 'categories-'))
            ->map(fn (string $class): string => Str::after($class, 'categories-'))->unique();

        foreach ($slugs as $slug) {
            $path = "/categories/{$slug}/";
            $page = $this->source->page('https://www.silverwebbuzz.com'.$path);
            $name = $page['h1'][0] ?? null ?: Str::headline(str_replace('-', ' ', $slug));
            $this->saveTerm(Category::class, 'case_study', ['slug' => $slug, 'name' => $name, 'description' => '', 'yoast_head_json' => []], $path);
        }

        foreach ($this->source->rest('tag-casestudy') as $term) {
            $this->saveTerm(Tag::class, 'case_study', $term, LegacySource::pathOf((string) $term['link']));
        }

        $imported = [...Category::query()->pluck('path')->all(), ...Tag::query()->pluck('path')->all(),
            ...array_map(fn (string $line): string => Str::after($line, ' '), $this->report['created'])];
        foreach (array_diff($kept, $imported, ['/qanda/']) as $path) {
            $this->report['emptyArchives'][] = $path;
        }
    }

    /**
     * Creates the author profiles (never changes existing ones) and links imported posts and Q&A
     * that have no author yet to the profile named in their legacy by-line.
     */
    public function importAuthors(): void
    {
        foreach (self::AUTHORS as $name => $profile) {
            $author = Author::query()->where('slug', $profile['slug'])->first();

            if ($author === null && ! $this->dryRun) {
                $photo = $this->media->import($profile['photo'], $name);
                $author = Author::query()->create([
                    'name' => $name,
                    'slug' => $profile['slug'],
                    'job_title' => $profile['job_title'],
                    'bio' => $profile['bio'],
                    'photo_media_id' => $photo?->id,
                    'links' => $profile['links'],
                ]);
                $this->report['created'][] = "Author {$name}";
            } elseif ($author) {
                $this->report['skipped'][] = "Author {$name}";
            }

            if ($author === null) {
                continue;
            }

            foreach ([Post::class, Question::class] as $class) {
                $linked = $class::query()->whereNull('author_profile_id')->where('legacy->author', $name)->update(['author_profile_id' => $author->id]);
                if ($linked > 0) {
                    $this->report['notes'][] = "Linked {$linked} ".class_basename($class)." record(s) to author {$name}.";
                }
            }
        }
    }

    public function importPosts(?int $limit = null): void
    {
        foreach (array_slice($this->source->kept('blog'), 0, $limit) as $row) {
            $this->importArticle(Post::class, 'post', $row);
        }
    }

    public function importQuestions(?int $limit = null): void
    {
        foreach (array_slice($this->source->kept('qa'), 0, $limit) as $row) {
            $this->importArticle(Question::class, 'question', $row);
        }
    }

    public function importCaseStudies(?int $limit = null): void
    {
        $rest = collect($this->source->rest('case_study'))->keyBy(fn (array $cs): string => LegacySource::pathOf((string) $cs['link']));

        foreach (array_slice($this->source->kept('portfolio'), 0, $limit) as $row) {
            $page = $this->source->page((string) $row['url']);
            if ($page === null) {
                $this->report['notes'][] = "No captured page for {$row['url']}.";

                continue;
            }

            $path = LegacySource::pathOf((string) $row['url']);
            $wp = $rest->get($path);
            $cleaned = $this->clean($page, 'caseStudy', null);
            $featured = $this->featuredFrom($wp) ?? ($cleaned->heroImageUrl ? $this->media->import($cleaned->heroImageUrl, (string) $cleaned->client) : null);
            $title = $cleaned->client ?: $this->plainTitle((string) ($wp['title']['rendered'] ?? $page['title']));
            $industry = collect($cleaned->facts)->firstWhere('label', 'Industry')['value'] ?? null;

            $record = $this->persist(CaseStudy::class, $path, [
                'title' => $title,
                'excerpt' => $cleaned->subtitle ?? $cleaned->firstParagraph,
                'blocks' => $this->articleBlocks($path, $cleaned),
                // Case studies were noindex on the old site; the plan makes them indexable.
                'seo' => array_filter([
                    'title' => $cleaned->subtitle ? Str::limit("{$title}: {$cleaned->subtitle}", 70, '') : $title.' case study',
                    'description' => $page['metaDescription'] ?? null ?: Str::limit((string) ($cleaned->subtitle ?? $cleaned->firstParagraph), 155),
                ]),
                'client' => $title,
                'industry' => $industry,
                'technologies' => $cleaned->technologies,
                'facts' => $cleaned->facts,
                'featured_media_id' => $featured?->id,
                'status' => ContentStatus::Published,
            ], $page, $row);

            if ($record && $wp) {
                $classes = $wp['class_list'] ?? [];
                $record->categories()->sync(Category::query()->where('scope', 'case_study')->whereIn('slug', $this->classSlugs($classes, 'categories-'))->pluck('id'));
                $record->tags()->sync(Tag::query()->where('scope', 'case_study')->whereIn('slug', $this->classSlugs($classes, 'tag-casestudy-'))->pluck('id'));
            }
        }
    }

    public function importPages(?int $limit = null): void
    {
        $rows = [...$this->source->kept('page'), ...$this->source->kept('service'), ...$this->source->kept('product'), ...$this->source->kept('category')];

        foreach (array_slice($rows, 0, $limit) as $row) {
            $path = LegacySource::pathOf((string) $row['url']);
            $page = $this->source->page((string) $row['url']);

            // Archives are generated from categories and tags; the home page is built in the CMS already.
            if ($path === '/' || $page === null || ($row['type'] === 'category' && $path !== '/qanda/') || isset(self::LISTINGS[$path])) {
                continue;
            }

            $cleaned = $this->clean($page, 'page', null);
            $title = $cleaned->heading ?: $this->plainTitle((string) $page['title']);
            $blocks = [
                ['id' => $this->blockId($path, 'hero'), 'type' => 'hero', 'data' => array_filter(['title' => $title, 'breadcrumbs' => [['label' => 'Home', 'href' => '/'], ['label' => $title]]]), 'settings' => []],
                ...$this->articleBlocks($path, $cleaned),
            ];

            $this->persist(Page::class, $path, [
                'kind' => $this->kindFor($path, (string) $row['type']),
                'title' => $title,
                'excerpt' => $page['metaDescription'] ?? null ?: $cleaned->firstParagraph,
                'blocks' => $blocks,
                'seo' => $this->seoFrom($page),
                'status' => ContentStatus::Draft,
            ], $page, $row);
        }
    }

    /**
     * /blogs/, /case-study/ and /qanda/: a heading and a paginated list of every published item.
     * Wording comes from the old listing pages' own title and description.
     */
    public function importListings(): void
    {
        foreach (self::LISTINGS as $path => $type) {
            $page = $this->source->page('https://www.silverwebbuzz.com'.$path);
            $row = collect($this->source->kept())->first(fn (array $r): bool => LegacySource::pathOf((string) $r['url']) === $path) ?? ['url' => 'https://www.silverwebbuzz.com'.$path];
            $title = $page['h1'][0] ?? null ?: $this->plainTitle((string) ($page['title'] ?? Str::headline(trim($path, '/'))));
            $title = trim(preg_replace('/\s+/u', ' ', $title) ?? $title);

            $this->persist(Page::class, $path, [
                'kind' => PageKind::Page,
                'title' => $title,
                'excerpt' => $page['metaDescription'] ?? null,
                'blocks' => [
                    ['id' => $this->blockId($path, 'hero'), 'type' => 'hero', 'data' => array_filter([
                        'title' => $title,
                        'lead' => $page['metaDescription'] ?? null,
                        'breadcrumbs' => [['label' => 'Home', 'href' => '/'], ['label' => $title]],
                    ]), 'settings' => []],
                    ['id' => $this->blockId($path, 'list'), 'type' => 'contentList', 'data' => ['source' => $type, 'perPage' => 12], 'settings' => []],
                ],
                'seo' => $page ? $this->seoFrom($page) : [],
                'status' => ContentStatus::Published,
            ], $page ?? [], $row);
        }
    }

    /**
     * @param  class-string<Post|Question>  $class
     * @param  array<string, mixed>  $row
     */
    private function importArticle(string $class, string $profile, array $row): void
    {
        $page = $this->source->page((string) $row['url']);
        if ($page === null) {
            $this->report['notes'][] = "No captured page for {$row['url']}.";

            return;
        }

        $path = LegacySource::pathOf((string) $row['url']);
        $featuredUrl = $page['openGraph']['og:image'] ?? null;
        $cleaned = $this->clean($page, $profile, $featuredUrl);
        $featured = $featuredUrl ? $this->media->import($featuredUrl, (string) ($cleaned->heading ?? '')) : null;
        $attributes = [
            'title' => $cleaned->heading ?: $this->plainTitle((string) $page['title']),
            'excerpt' => $page['metaDescription'] ?? null ?: $cleaned->firstParagraph,
            'blocks' => $this->articleBlocks($path, $cleaned),
            'seo' => $this->seoFrom($page),
            'featured_media_id' => $featured?->id,
            'status' => ContentStatus::Published,
        ];

        if ($class === Post::class) {
            $attributes['reading_minutes'] = max(1, (int) ceil($cleaned->words / 225));
        }

        $record = $this->persist($class, $path, $attributes, $page, $row, author: str_contains((string) $page['contentHtml'], 'bhavik-sir') ? 'Bhavik Koradiya' : null);

        if ($record instanceof Post) {
            $paths = array_map(fn (string $url): string => self::CATEGORY_ALIASES[LegacySource::pathOf($url)] ?? LegacySource::pathOf($url), $cleaned->categoryUrls);
            $record->categories()->sync(Category::query()->where('scope', 'post')->whereIn('path', $paths)->pluck('id'));
        }
    }

    /**
     * @param  array<string, mixed>  $page
     */
    private function clean(array $page, string $profile, ?string $featuredUrl): CleanedContent
    {
        return $this->cleaner->clean(
            (string) ($page['contentHtml'] ?? ''),
            $profile,
            fn (string $src, string $alt): ?array => $this->media->inlineImage($src, $alt),
            fn (string $href): ?string => $this->rewriteLink($href),
            $featuredUrl,
        );
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function articleBlocks(string $path, CleanedContent $cleaned): array
    {
        $blocks = [];

        if (trim(strip_tags($cleaned->html, '<img>')) !== '') {
            $blocks[] = ['id' => $this->blockId($path, 'body'), 'type' => 'richText', 'data' => ['html' => $cleaned->html], 'settings' => []];
        }

        if ($cleaned->faq !== []) {
            $blocks[] = ['id' => $this->blockId($path, 'faq'), 'type' => 'faq', 'data' => $cleaned->faq, 'settings' => []];
        }

        return $blocks;
    }

    /**
     * Old-site links become relative; links to removed pages are unwrapped (kept as plain text).
     */
    private function rewriteLink(string $href): ?string
    {
        $href = html_entity_decode($href);
        $parts = parse_url($href);

        if ($parts === false) {
            return null;
        }

        $host = strtolower($parts['host'] ?? '');

        if (isset($parts['scheme']) && ! in_array($parts['scheme'], ['http', 'https', 'mailto', 'tel'], true)) {
            return null;
        }

        if ($host !== '' && ! in_array($host, config('cms.import.legacy_hosts'), true)) {
            return $href;
        }

        if (in_array($parts['scheme'] ?? '', ['mailto', 'tel'], true)) {
            return $href;
        }

        $path = $parts['path'] ?? '/';

        if (str_starts_with($path, '/wp-content/')) {
            $media = $this->media->import($href);

            return $media?->url();
        }

        $path = Paths::normalize($path);
        $this->removed ??= $this->source->removedPaths();

        if (isset($this->removed[$path])) {
            return null;
        }

        return $path.(isset($parts['fragment']) ? '#'.$parts['fragment'] : '');
    }

    /**
     * Creates the record, or (with --refresh) updates it if it is unchanged since its import.
     *
     * @template T of Model
     *
     * @param  class-string<T>  $class
     * @param  array<string, mixed>  $attributes
     * @param  array<string, mixed>  $page
     * @param  array<string, mixed>  $row
     * @return T|null
     */
    private function persist(string $class, string $path, array $attributes, array $page, array $row, ?string $author = null): ?Model
    {
        $label = class_basename($class).' '.$path;
        $record = $class::query()->where('path', $path)->first();
        $checksum = $this->checksum($attributes);

        if ($record) {
            $stored = $record->legacy['checksum'] ?? null;
            // Publishing or unpublishing is not a content edit: compare as if the status were still the imported one.
            $current = [...$record->only(array_keys($attributes)), ...array_intersect_key($attributes, ['status' => true])];
            if (! $this->refresh || $stored === null || $stored !== $this->checksum($current)) {
                $this->report['skipped'][] = $label.($this->refresh && $stored ? ' (edited in the admin)' : '');

                return null;
            }
        } elseif (Paths::isTaken($path)) {
            $this->report['skipped'][] = $label.' (path used by another record)';

            return null;
        }

        if ($this->dryRun) {
            $this->report[$record ? 'refreshed' : 'created'][] = $label;

            return null;
        }

        $dates = $page['dates'] ?? [];
        // A refresh keeps the record's current status (an editor may have published it).
        $fill = $record ? array_diff_key($attributes, ['status' => true]) : $attributes;
        $record ??= new $class(['path' => $path]);
        $record->fill([
            ...$fill,
            'published_at' => isset($dates['published']) ? Carbon::parse($dates['published']) : null,
            'legacy' => array_filter([
                'url' => $row['url'] ?? null,
                'wp_id' => $page['wp']['id'] ?? null,
                'decision' => $row['decision'] ?? null,
                'clicks_3m' => $row['clicks_3m'] ?? null,
                'impressions_3m' => $row['impressions_3m'] ?? null,
                'old_title' => $page['title'] ?? null,
                'author' => $author,
                'imported_at' => now()->toAtomString(),
                'checksum' => $checksum,
            ], fn (mixed $value): bool => $value !== null),
        ]);

        $isNew = ! $record->exists;
        if ($isNew) {
            $record->timestamps = false;
            $record->created_at = isset($dates['published']) ? Carbon::parse($dates['published']) : now();
            $record->updated_at = isset($dates['modified']) ? Carbon::parse($dates['modified']) : now();
        }
        $record->save();
        $record->timestamps = true;

        $this->report[$isNew ? 'created' : 'refreshed'][] = $label;

        return $record;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function checksum(array $attributes): string
    {
        return md5((string) json_encode(self::canonical($attributes)));
    }

    /**
     * Enums as values and object keys sorted at every level: MySQL JSON columns re-order keys,
     * so the checksum must not depend on key order.
     */
    private static function canonical(mixed $value): mixed
    {
        if ($value instanceof \BackedEnum) {
            return $value->value;
        }

        if (! is_array($value)) {
            return $value;
        }

        $value = array_map(fn (mixed $item): mixed => self::canonical($item), $value);

        if (! array_is_list($value)) {
            ksort($value);
        }

        return $value;
    }

    /**
     * @param  class-string<Category|Tag>  $class
     * @param  array<string, mixed>  $term
     */
    private function saveTerm(string $class, string $scope, array $term, string $path): void
    {
        $label = class_basename($class)." {$path}";

        if ($class::query()->where('path', $path)->exists() || Paths::isTaken($path)) {
            $this->report['skipped'][] = $label;

            return;
        }

        if (! $this->dryRun) {
            $yoast = $term['yoast_head_json'] ?? [];
            $class::query()->create([
                'scope' => $scope,
                'name' => html_entity_decode((string) $term['name']),
                'slug' => (string) $term['slug'],
                'path' => $path,
                'description' => filled($term['description'] ?? null) ? strip_tags((string) $term['description']) : null,
                'seo' => array_filter([
                    'title' => isset($yoast['title']) ? $this->plainTitle((string) $yoast['title']) : null,
                    'description' => $yoast['description'] ?? null,
                ]),
            ]);
        }

        $this->report['created'][] = $label;
    }

    /**
     * @param  array<string, mixed>  $page
     * @return array<string, mixed>
     */
    private function seoFrom(array $page): array
    {
        return array_filter([
            'title' => filled($page['title'] ?? null) ? $this->plainTitle((string) $page['title']) : null,
            'description' => $page['metaDescription'] ?? null,
            'noindex' => str_contains(strtolower((string) ($page['metaRobots'] ?? '')), 'noindex') ? true : null,
        ], fn (mixed $value): bool => $value !== null && $value !== '');
    }

    /**
     * @param  array<string, mixed>|null  $wp
     */
    private function featuredFrom(?array $wp): ?Media
    {
        $id = (int) ($wp['featured_media'] ?? 0);
        if ($id === 0) {
            return null;
        }

        $attachment = collect($this->source->rest('media'))->firstWhere('id', $id);

        return $attachment ? $this->media->import((string) $attachment['source_url'], (string) ($attachment['alt_text'] ?? '')) : null;
    }

    /** "Title - SilverWebBuzz" → "Title" (the front end adds the site name). */
    private function plainTitle(string $title): string
    {
        $title = html_entity_decode($title, ENT_QUOTES | ENT_HTML5);

        return trim(preg_replace('/\s*[-|–—]\s*Silver\s?Web\s?Buzz\s*$/iu', '', $title) ?? $title);
    }

    /**
     * @param  list<string>  $classes
     * @return list<string>
     */
    private function classSlugs(array $classes, string $prefix): array
    {
        return array_values(array_map(fn (string $c): string => Str::after($c, $prefix), array_filter($classes, fn (string $c): bool => str_starts_with($c, $prefix))));
    }

    private function kindFor(string $path, string $type): PageKind
    {
        return match (true) {
            in_array($path, self::LEGAL_PATHS, true) => PageKind::Legal,
            str_starts_with($path, '/hire-') => PageKind::Hire,
            in_array($type, ['service', 'product'], true) => PageKind::Service,
            default => PageKind::Page,
        };
    }

    private function blockId(string $path, string $name): string
    {
        return $name.'-'.substr(md5($path.$name), 0, 6);
    }
}
