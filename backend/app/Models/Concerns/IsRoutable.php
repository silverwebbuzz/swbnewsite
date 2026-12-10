<?php

namespace App\Models\Concerns;

use App\Enums\ContentStatus;
use App\Models\Media;
use App\Models\Revision;
use App\Models\User;
use App\Support\Paths;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Shared behaviour of every public record that owns a URL path:
 * publishing state, SEO fields, featured image, author and revision history.
 *
 * @mixin Model
 */
trait IsRoutable
{
    public static function bootIsRoutable(): void
    {
        static::saving(function (self $model): void {
            $model->path = Paths::normalize((string) $model->path);
        });

        static::updating(function (self $model): void {
            if ($model->isDirty(['title', 'blocks', 'seo', 'excerpt', 'path', 'status'])) {
                $model->revisions()->create([
                    'user_id' => auth()->id(),
                    'data' => $model->getRawOriginal(),
                    'created_at' => now(),
                ]);
            }
        });
    }

    public function initializeIsRoutable(): void
    {
        $this->mergeCasts([
            'status' => ContentStatus::class,
            'published_at' => 'datetime',
            'blocks' => 'array',
            'seo' => 'array',
            'legacy' => 'array',
            'show_in_sitemap' => 'boolean',
        ]);
    }

    /**
     * Records visitors may see: published, and not scheduled for later.
     *
     * @param  Builder<static>  $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('status', ContentStatus::Published->value)
            ->where(fn (Builder $q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()));
    }

    public function isLive(): bool
    {
        return $this->status === ContentStatus::Published
            && ($this->published_at === null || $this->published_at->isPast());
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'featured_media_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /**
     * @return MorphMany<Revision, $this>
     */
    public function revisions(): MorphMany
    {
        return $this->morphMany(Revision::class, 'revisionable')->latest('id');
    }
}
