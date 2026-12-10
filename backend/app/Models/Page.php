<?php

namespace App\Models;

use App\Enums\PageKind;
use App\Models\Concerns\IsRoutable;
use Database\Factories\PageFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Block-built page: home, service, hire, UAE and legal pages.
 */
#[Fillable(['kind', 'title', 'path', 'status', 'published_at', 'excerpt', 'blocks', 'seo', 'featured_media_id', 'author_id', 'show_in_sitemap', 'legacy'])]
class Page extends Model
{
    /** @use HasFactory<PageFactory> */
    use HasFactory, IsRoutable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['kind' => PageKind::class];
    }
}
