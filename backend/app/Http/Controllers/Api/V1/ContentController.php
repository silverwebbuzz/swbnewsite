<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ContentResource;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Models\Tag;
use App\Support\BlockHydrator;
use App\Support\Paths;
use App\Support\PreviewToken;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Read-only content API used by the Next.js server (never by browsers directly).
 */
class ContentController extends Controller
{
    /**
     * Models with their own page template.
     *
     * @var list<class-string<Model>>
     */
    private const CONTENT_MODELS = [Page::class, Post::class, CaseStudy::class, Question::class];

    /**
     * GET /api/v1/content?path=/services/x/  (add &preview=token for drafts)
     *
     * Listing pages and archives also answer /…/page/N/ (N ≥ 2) while that page has items.
     */
    public function show(Request $request): ContentResource|JsonResponse
    {
        $request->validate(['path' => ['required', 'string', 'max:500'], 'preview' => ['nullable', 'string', 'max:200']]);
        $path = Paths::normalize($request->string('path')->toString());
        $preview = PreviewToken::isValid($request->query('preview'), $path);
        $listPage = 1;

        if (preg_match('#^(/.*?/)page/(\d{1,4})/$#', $path, $m) && (int) $m[2] >= 2) {
            [$path, $listPage] = [$m[1], (int) $m[2]];
        }

        $request->attributes->set('listPage', $listPage);
        $response = $this->resolve($path, $preview, $request);

        if ($response === null) {
            return response()->json(['message' => 'Not found.'], 404);
        }

        if ($listPage > 1) {
            $data = $response instanceof ContentResource ? $response->resolve($request) : $response->getData(true)['data'];
            $list = collect($data['blocks'])->firstWhere('type', 'contentList');

            if ($list === null || $listPage > $list['data']['pagination']['lastPage']) {
                return response()->json(['message' => 'Not found.'], 404);
            }
        }

        return $response;
    }

    private function resolve(string $path, bool $preview, Request $request): ContentResource|JsonResponse|null
    {
        foreach (self::CONTENT_MODELS as $class) {
            $query = $class::query()->with('featuredMedia')->where('path', $path);
            $record = $preview ? $query->first() : $query->published()->first();

            if ($record) {
                return new ContentResource($record);
            }
        }

        foreach ([Category::class, Tag::class] as $class) {
            $term = $class::query()->where('path', $path)->first();

            if ($term && $this->termHasItems($term)) {
                return response()->json(['data' => $this->archive($term, $request)]);
            }
        }

        return null;
    }

    /**
     * Category or tag archive, in the same shape as a page: heading plus a paginated list.
     *
     * @return array<string, mixed>
     */
    private function archive(Category|Tag $term, Request $request): array
    {
        $source = $term->scope === 'case_study' ? 'caseStudy' : 'post';
        $section = $source === 'caseStudy' ? ['label' => 'Case studies', 'href' => '/case-study/'] : ['label' => 'Blog', 'href' => '/blogs/'];
        $seo = $term->seo ?? [];
        $lead = $term->description ?: ($source === 'caseStudy' ? "Client projects in {$term->name}." : "Articles about {$term->name}.");
        $key = $term instanceof Category ? 'category_id' : 'tag_id';

        return [
            'type' => 'archive',
            'kind' => null,
            'path' => $term->path,
            'title' => $term->name,
            'excerpt' => $term->description,
            'seo' => ['title' => $seo['title'] ?? $term->name, 'description' => $seo['description'] ?? $lead],
            'blocks' => app(BlockHydrator::class)->hydrate([
                ['id' => 'archive-hero', 'type' => 'hero', 'data' => ['title' => $term->name, 'lead' => $lead,
                    'breadcrumbs' => [['label' => 'Home', 'href' => '/'], $section, ['label' => $term->name]]]],
                ['id' => 'archive-list', 'type' => 'contentList', 'data' => ['source' => $source, 'perPage' => 12, $key => $term->id]],
            ], (int) $request->attributes->get('listPage', 1)),
            'featuredImage' => null,
            'meta' => null,
            'related' => [],
            'publishedAt' => null,
            'updatedAt' => $term->updated_at?->toAtomString(),
        ];
    }

    private function termHasItems(Category|Tag $term): bool
    {
        $relation = $term->scope === 'case_study' ? 'caseStudies' : 'posts';

        return $term->{$relation}()->published()->exists();
    }

    /**
     * Archives that list at least one published item.
     *
     * @return list<Category|Tag>
     */
    private function liveTerms(): array
    {
        $terms = [];

        foreach ([Category::class, Tag::class] as $class) {
            foreach ($class::query()->get() as $term) {
                if ($this->termHasItems($term)) {
                    $terms[] = $term;
                }
            }
        }

        return $terms;
    }

    /**
     * GET /api/v1/paths: every live path with its type, for the front end's 404 check.
     */
    public function paths(): JsonResponse
    {
        $paths = [];

        foreach (self::CONTENT_MODELS as $class) {
            $type = ContentResource::typeOf(new $class);
            $class::query()->published()->pluck('path')->each(function (string $path) use (&$paths, $type): void {
                $paths[] = ['path' => $path, 'type' => $type];
            });
        }

        foreach ($this->liveTerms() as $term) {
            $paths[] = ['path' => $term->path, 'type' => 'archive'];
        }

        return response()->json(['data' => $paths]);
    }

    /**
     * GET /api/v1/sitemap: indexable paths with title, description and last-modified date (sitemap.xml, llms.txt).
     */
    public function sitemap(): JsonResponse
    {
        // Built from every published record (with images), so it is cached until content changes
        // (ContentObserver forgets it). The front end also caches it, by the "sitemap" tag.
        return response()->json(['data' => Cache::rememberForever(self::SITEMAP_CACHE_KEY, fn (): array => $this->sitemapEntries())]);
    }

    /** Cache key of the sitemap entry list. */
    public const SITEMAP_CACHE_KEY = 'api:v1:sitemap';

    /**
     * @return list<array<string, mixed>>
     */
    private function sitemapEntries(): array
    {
        $entries = [];

        foreach (self::CONTENT_MODELS as $class) {
            $type = ContentResource::typeOf(new $class);
            $columns = ['path', 'title', 'excerpt', 'seo', 'blocks', 'featured_media_id', 'updated_at', ...($class === Page::class ? ['kind'] : [])];
            $class::query()->published()->where('show_in_sitemap', true)->with('featuredMedia')->get($columns)
                ->reject(fn (Model $record): bool => ! empty($record->seo['noindex']))
                ->each(function (Model $record) use (&$entries, $type): void {
                    $entries[] = [
                        'path' => $record->path,
                        'type' => $type,
                        'kind' => $record instanceof Page ? $record->kind->value : null,
                        'title' => $record->title,
                        'description' => $record->seo['description'] ?? $record->excerpt ?? '',
                        'lastModified' => $record->updated_at?->toAtomString(),
                        'images' => $this->sitemapImages($record),
                    ];
                });
        }

        foreach ($this->liveTerms() as $term) {
            if (empty($term->seo['noindex'])) {
                $entries[] = ['path' => $term->path, 'type' => 'archive', 'title' => $term->name, 'description' => $term->seo['description'] ?? $term->description ?? '', 'lastModified' => $term->updated_at?->toAtomString()];
            }
        }

        return $entries;
    }

    /**
     * Images for the image sitemap: the featured image plus images inside rich text (posts and
     * case studies), as site-relative /media/ URLs.
     *
     * @return list<string>
     */
    private function sitemapImages(Model $record): array
    {
        $images = $record->featuredMedia ? [$record->featuredMedia->toImageRef()['src'] ?? null] : [];

        foreach ($record->blocks ?? [] as $block) {
            if (($block['type'] ?? null) === 'richText' && preg_match_all('#<img[^>]+src="(/media/[^"]+)"#', (string) ($block['data']['html'] ?? ''), $matches)) {
                array_push($images, ...$matches[1]);
            }
        }

        return array_values(array_unique(array_filter($images, fn (?string $src): bool => $src !== null && ! str_ends_with($src, '.svg'))));
    }

    /**
     * GET /api/v1/search?q=…: published pages, posts, case studies and Q&A whose title or
     * description contains every word of the query. Titles that match rank first.
     */
    public function search(Request $request): JsonResponse
    {
        $request->validate(['q' => ['required', 'string', 'min:2', 'max:100']]);
        $words = array_slice(array_filter(preg_split('/\s+/', mb_strtolower($request->string('q')->trim()->toString())) ?: [], fn (string $word): bool => mb_strlen($word) >= 2), 0, 6);
        $labels = [Page::class => 'Page', Post::class => 'Blog', CaseStudy::class => 'Case study', Question::class => 'Q&A'];
        $results = collect();

        foreach (self::CONTENT_MODELS as $class) {
            $query = $class::query()->published()->where('show_in_sitemap', true);
            foreach ($words as $word) {
                $like = '%'.addcslashes($word, '%_\\').'%';
                $query->where(fn ($q) => $q->whereRaw('LOWER(title) LIKE ?', [$like])->orWhereRaw('LOWER(excerpt) LIKE ?', [$like])->orWhereRaw('LOWER(seo) LIKE ?', [$like]));
            }
            $query->limit(40)->get(['path', 'title', 'excerpt', 'seo', ...($class === Page::class ? ['kind'] : [])])
                ->each(function (Model $record) use ($results, $labels, $words): void {
                    $title = mb_strtolower($record->title);
                    $results->push([
                        'title' => $record->title,
                        'href' => $record->path,
                        'excerpt' => $record->seo['description'] ?? $record->excerpt,
                        'label' => $record instanceof Page ? $record->kind->label() : $labels[$record::class],
                        'score' => count(array_filter($words, fn (string $word): bool => str_contains($title, $word))),
                    ]);
                });
        }

        return response()->json(['data' => $results->sortByDesc('score')->take(20)->map(fn (array $item): array => array_filter(array_diff_key($item, ['score' => 1])))->values()]);
    }
}
