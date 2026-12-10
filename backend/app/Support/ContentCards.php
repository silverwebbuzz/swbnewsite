<?php

namespace App\Support;

use App\Models\CaseStudy;
use App\Models\Post;
use App\Models\Question;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

/**
 * Listing cards for blog posts, case studies and Q&A: used by the contentList block
 * (listing pages and archives) and by the "related" list on each article.
 */
class ContentCards
{
    /** @var array<string, class-string<Post|CaseStudy|Question>> */
    public const SOURCES = ['post' => Post::class, 'caseStudy' => CaseStudy::class, 'question' => Question::class];

    /**
     * @return Builder<Post|CaseStudy|Question>
     */
    public static function query(string $source): Builder
    {
        $class = self::SOURCES[$source] ?? Post::class;
        $query = $class::query()->published()->with('featuredMedia')->latest('published_at')->latest('id');

        if ($class !== Question::class) {
            $query->with('categories:id,name,path');
        }

        return $query;
    }

    /**
     * @return LengthAwarePaginator<int, Post|CaseStudy|Question>
     */
    public static function paginate(string $source, int $perPage, int $page, ?int $categoryId = null, ?int $tagId = null): LengthAwarePaginator
    {
        $query = self::query($source);

        if ($categoryId) {
            $query->whereHas('categories', fn (Builder $q) => $q->whereKey($categoryId));
        }

        if ($tagId) {
            $query->whereHas('tags', fn (Builder $q) => $q->whereKey($tagId));
        }

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * Up to $limit other published items, preferring ones that share a category.
     *
     * @return list<array<string, mixed>>
     */
    public static function related(Post|CaseStudy|Question $record, int $limit = 3): array
    {
        $source = array_search($record::class, self::SOURCES, true) ?: 'post';
        $categoryIds = $record instanceof Question ? [] : $record->categories()->pluck('categories.id')->all();
        $items = new Collection;

        if ($categoryIds !== []) {
            $items = self::query($source)->whereKeyNot($record->getKey())
                ->whereHas('categories', fn (Builder $q) => $q->whereKey($categoryIds))->limit($limit)->get();
        }

        if ($items->count() < $limit) {
            $items = $items->concat(self::query($source)->whereKeyNot([$record->getKey(), ...$items->modelKeys()])->limit($limit - $items->count())->get());
        }

        return $items->map(fn (Model $item): array => self::card($item))->values()->all();
    }

    /**
     * @return array<string, mixed>
     */
    public static function card(Model $item): array
    {
        /** @var Post|CaseStudy|Question $item */
        return array_filter([
            'title' => $item->title,
            'href' => $item->path,
            'excerpt' => $item->excerpt,
            'date' => $item->published_at?->toAtomString(),
            'image' => $item->featuredMedia?->toImageRef(),
            'label' => match (true) {
                $item instanceof CaseStudy => $item->industry ?: $item->categories->first()?->name,
                $item instanceof Post => $item->categories->first()?->name,
                default => $item->topic,
            },
            'readingMinutes' => $item instanceof Post ? $item->reading_minutes : null,
        ], fn (mixed $value): bool => $value !== null && $value !== '');
    }
}
