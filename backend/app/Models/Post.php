<?php

namespace App\Models;

use App\Models\Concerns\IsRoutable;
use Database\Factories\PostFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Blog article (/blog/...).
 */
#[Fillable(['title', 'path', 'status', 'published_at', 'excerpt', 'blocks', 'seo', 'featured_media_id', 'author_id', 'author_profile_id', 'show_in_sitemap', 'legacy', 'reading_minutes'])]
class Post extends Model
{
    /** @use HasFactory<PostFactory> */
    use HasFactory, IsRoutable;

    /**
     * @return BelongsToMany<Category, $this>
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class);
    }

    /**
     * @return BelongsToMany<Tag, $this>
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    /**
     * Public by-line (author profile), separate from the admin user who edits the record.
     *
     * @return BelongsTo<Author, $this>
     */
    public function authorProfile(): BelongsTo
    {
        return $this->belongsTo(Author::class, 'author_profile_id');
    }
}
