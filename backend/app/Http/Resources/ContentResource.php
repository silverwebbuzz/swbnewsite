<?php

namespace App\Http\Resources;

use App\Models\CaseStudy;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Support\BlockHydrator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A routable record in the shape the Next.js front end renders (lib/types.ts Page).
 *
 * @mixin Page|Post|CaseStudy|Question
 */
class ContentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $seo = $this->seo ?? [];
        $ogImage = isset($seo['og_image_id']) ? Media::query()->find($seo['og_image_id']) : $this->featuredMedia;

        return [
            'type' => self::typeOf($this->resource),
            'kind' => $this->resource instanceof Page ? $this->kind->value : null,
            'path' => $this->path,
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'seo' => array_filter([
                'title' => $seo['title'] ?? $this->title,
                'description' => $seo['description'] ?? $this->excerpt ?? '',
                'canonical' => $seo['canonical'] ?? null,
                'robots' => ! empty($seo['noindex']) ? ['index' => false, 'follow' => true] : null,
                'ogImage' => $ogImage?->toImageRef(),
            ], fn (mixed $value): bool => $value !== null),
            'blocks' => app(BlockHydrator::class)->hydrate($this->blocks),
            'featuredImage' => $this->featuredMedia?->toImageRef(),
            'publishedAt' => $this->published_at?->toAtomString(),
            'updatedAt' => $this->updated_at?->toAtomString(),
        ];
    }

    public static function typeOf(object $model): string
    {
        return match ($model::class) {
            Post::class => 'post',
            CaseStudy::class => 'caseStudy',
            Question::class => 'question',
            default => 'page',
        };
    }
}
