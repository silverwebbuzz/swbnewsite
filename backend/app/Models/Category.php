<?php

namespace App\Models;

use App\Support\Paths;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Blog category with its own archive path.
 */
#[Fillable(['name', 'slug', 'path', 'description', 'seo'])]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (self $model): void {
            $model->path = Paths::normalize((string) $model->path);
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['seo' => 'array'];
    }

    /**
     * @return BelongsToMany<Post, $this>
     */
    public function posts(): BelongsToMany
    {
        return $this->belongsToMany(Post::class);
    }
}
