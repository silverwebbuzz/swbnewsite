<?php

namespace App\Models;

use App\Models\Concerns\IsRoutable;
use Database\Factories\CaseStudyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Client case study (/case-study/...).
 */
#[Fillable(['title', 'path', 'status', 'published_at', 'excerpt', 'blocks', 'seo', 'featured_media_id', 'author_id', 'show_in_sitemap', 'legacy', 'client', 'industry', 'technologies', 'website_url', 'facts'])]
class CaseStudy extends Model
{
    /** @use HasFactory<CaseStudyFactory> */
    use HasFactory, IsRoutable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['technologies' => 'array', 'facts' => 'array'];
    }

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
}
