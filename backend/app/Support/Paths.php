<?php

namespace App\Support;

use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use App\Models\Tag;
use Illuminate\Database\Eloquent\Model;

/**
 * Site paths: one namespace shared by every routable model.
 * Paths always start and end with a slash, like the old WordPress URLs.
 */
class Paths
{
    /**
     * Models that own public paths, in the order the resolver checks them.
     *
     * @var list<class-string<Model>>
     */
    public const MODELS = [Page::class, Post::class, CaseStudy::class, Question::class, Category::class, Tag::class];

    public static function normalize(string $path): string
    {
        $path = '/'.trim(preg_replace('#/+#', '/', strtolower(trim($path))) ?? '', '/');

        return $path === '/' ? '/' : $path.'/';
    }

    /**
     * Is the path already used by another record (in any routable table)?
     */
    public static function isTaken(string $path, ?Model $ignore = null): bool
    {
        $path = self::normalize($path);

        foreach (self::MODELS as $class) {
            $query = $class::query()->where('path', $path);

            if ($ignore instanceof $class && $ignore->exists) {
                $query->whereKeyNot($ignore->getKey());
            }

            if ($query->exists()) {
                return true;
            }
        }

        return false;
    }
}
