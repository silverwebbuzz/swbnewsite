<?php

namespace App\Http\Resources;

use App\Models\CaseStudy;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Support\BlockHydrator;
use App\Support\ContentCards;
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
            'blocks' => app(BlockHydrator::class)->hydrate($this->blocks, (int) $request->attributes->get('listPage', 1)),
            'featuredImage' => $this->featuredMedia?->toImageRef(),
            'meta' => $this->meta(),
            'related' => $this->resource instanceof Page ? [] : ContentCards::related($this->resource),
            'publishedAt' => $this->published_at?->toAtomString(),
            'updatedAt' => $this->updated_at?->toAtomString(),
        ];
    }

    /**
     * Type-specific facts shown by the article and case-study templates.
     *
     * @return array<string, mixed>|null
     */
    private function meta(): ?array
    {
        $terms = fn (iterable $terms): array => collect($terms)->map(fn ($term): array => ['name' => $term->name, 'path' => $term->path])->values()->all();
        $author = $this->resource instanceof Post || $this->resource instanceof Question
            ? ($this->authorProfile?->toProfile() ?? (isset($this->legacy['author']) ? ['name' => $this->legacy['author']] : null))
            : null;

        return match (true) {
            $this->resource instanceof Post => array_filter([
                'categories' => $terms($this->categories),
                'tags' => $terms($this->tags),
                'readingMinutes' => $this->reading_minutes,
                'author' => $author,
            ]),
            $this->resource instanceof CaseStudy => array_filter([
                'client' => $this->client,
                'industry' => $this->industry,
                'technologies' => $this->technologies,
                'facts' => $this->facts,
                'websiteUrl' => $this->website_url,
                'categories' => $terms($this->categories),
                'tags' => $terms($this->tags),
            ]),
            $this->resource instanceof Question => array_filter(['topic' => $this->topic, 'author' => $author]),
            default => null,
        };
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
