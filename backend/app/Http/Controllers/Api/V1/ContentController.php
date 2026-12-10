<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ContentResource;
use App\Models\CaseStudy;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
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
     */
    public function show(Request $request): ContentResource|JsonResponse
    {
        $request->validate(['path' => ['required', 'string', 'max:500'], 'preview' => ['nullable', 'string', 'max:200']]);
        $path = Paths::normalize($request->string('path')->toString());
        $preview = PreviewToken::isValid($request->query('preview'), $path);

        foreach (self::CONTENT_MODELS as $class) {
            $query = $class::query()->with('featuredMedia')->where('path', $path);
            $record = $preview ? $query->first() : $query->published()->first();

            if ($record) {
                return new ContentResource($record);
            }
        }

        return response()->json(['message' => 'Not found.'], 404);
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

        return response()->json(['data' => $paths]);
    }

    /**
     * GET /api/v1/sitemap: indexable paths with last-modified dates.
     */
    public function sitemap(): JsonResponse
    {
        $entries = [];

        foreach (self::CONTENT_MODELS as $class) {
            $type = ContentResource::typeOf(new $class);
            $class::query()->published()->where('show_in_sitemap', true)->get(['path', 'seo', 'updated_at'])
                ->reject(fn (Model $record): bool => ! empty($record->seo['noindex']))
                ->each(function (Model $record) use (&$entries, $type): void {
                    $entries[] = ['path' => $record->path, 'type' => $type, 'lastModified' => $record->updated_at?->toAtomString()];
                });
        }

        return response()->json(['data' => $entries]);
    }
}
