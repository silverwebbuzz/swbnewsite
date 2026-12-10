<?php

namespace App\Models;

use Database\Factories\AuthorFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Public author profile for blog posts and Q&A (name, role, short bio, photo, profile links).
 */
#[Fillable(['name', 'slug', 'job_title', 'bio', 'photo_media_id', 'links'])]
class Author extends Model
{
    /** @use HasFactory<AuthorFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['links' => 'array'];
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function photo(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'photo_media_id');
    }

    /**
     * @return HasMany<Post, $this>
     */
    public function posts(): HasMany
    {
        return $this->hasMany(Post::class, 'author_profile_id');
    }

    /**
     * @return HasMany<Question, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class, 'author_profile_id');
    }

    /**
     * Shape used by the article template (lib/types.ts AuthorProfile).
     *
     * @return array<string, mixed>
     */
    public function toProfile(): array
    {
        return array_filter([
            'name' => $this->name,
            'jobTitle' => $this->job_title,
            'bio' => $this->bio,
            'photo' => $this->photo?->toImageRef(),
            'links' => array_values(array_filter($this->links ?? [], fn (array $link): bool => filled($link['url'] ?? null))),
        ], fn (mixed $value): bool => $value !== null && $value !== '' && $value !== []);
    }
}
