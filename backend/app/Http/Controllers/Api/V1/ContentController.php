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
        $entries = [];

        foreach (self::CONTENT_MODELS as $class) {
            $type = ContentResource::typeOf(new $class);
            $class::query()->published()->where('show_in_sitemap', true)->get(['path', 'title', 'excerpt', 'seo', 'updated_at'])
                ->reject(fn (Model $record): bool => ! empty($record->seo['noindex']))
                ->each(function (Model $record) use (&$entries, $type): void {
                    $entries[] = [
                        'path' => $record->path,
                        'type' => $type,
                        'title' => $record->title,
                        'description' => $record->seo['description'] ?? $record->excerpt ?? '',
                        'lastModified' => $record->updated_at?->toAtomString(),
                    ];
                });
        }

        foreach ($this->liveTerms() as $term) {
            if (empty($term->seo['noindex'])) {
                $entries[] = ['path' => $term->path, 'type' => 'archive', 'title' => $term->name, 'description' => $term->seo['description'] ?? $term->description ?? '', 'lastModified' => $term->updated_at?->toAtomString()];
            }
        }

        return response()->json(['data' => $entries]);
    }
}
