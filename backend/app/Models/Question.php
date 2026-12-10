<?php

namespace App\Models;

use App\Models\Concerns\IsRoutable;
use Database\Factories\QuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Developer Q&A article (/qanda/...).
 */
#[Fillable(['title', 'path', 'status', 'published_at', 'excerpt', 'blocks', 'seo', 'featured_media_id', 'author_id', 'show_in_sitemap', 'legacy', 'topic'])]
class Question extends Model
{
    /** @use HasFactory<QuestionFactory> */
    use HasFactory, IsRoutable;
}
