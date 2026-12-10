<?php

namespace App\Models;

use App\Models\Concerns\IsRoutable;
use Database\Factories\CaseStudyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Client case study (/case-study/...).
 */
#[Fillable(['title', 'path', 'status', 'published_at', 'excerpt', 'blocks', 'seo', 'featured_media_id', 'author_id', 'show_in_sitemap', 'legacy', 'client', 'industry', 'technologies', 'website_url'])]
class CaseStudy extends Model
{
    /** @use HasFactory<CaseStudyFactory> */
    use HasFactory, IsRoutable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['technologies' => 'array'];
    }
}
