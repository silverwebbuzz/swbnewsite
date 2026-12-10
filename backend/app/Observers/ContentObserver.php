<?php

namespace App\Observers;

use App\Jobs\RevalidateFrontend;
use App\Models\Author;
use App\Models\CaseStudy;
use App\Models\Category;
use App\Models\Form;
use App\Models\Menu;
use App\Models\Post;
use App\Models\Question;
use App\Models\Setting;
use App\Models\Tag;
use Illuminate\Database\Eloquent\Model;

/**
 * Refreshes the front end whenever published content, menus, settings or forms change.
 */
class ContentObserver
{
    /** Bulk jobs (the legacy import) switch this on and revalidate once at the end. */
    public static bool $muted = false;

    public function saved(Model $model): void
    {
        $this->revalidate($model);
    }

    public function deleted(Model $model): void
    {
        $this->revalidate($model);
    }

    private function revalidate(Model $model): void
    {
        if (self::$muted) {
            return;
        }

        $tags = match (true) {
            $model instanceof Menu, $model instanceof Setting => ['site'],
            $model instanceof Form => ['pages'],
            // Articles and terms appear in listings, archives and "related" lists on other pages.
            $model instanceof Post, $model instanceof CaseStudy, $model instanceof Question,
            $model instanceof Category, $model instanceof Tag => ['pages', 'paths', 'sitemap'],
            $model instanceof Author => ['pages'],
            default => array_values(array_unique(array_filter([
                'paths',
                'sitemap',
                'page:'.$model->getAttribute('path'),
                $model->wasChanged('path') ? 'page:'.$model->getOriginal('path') : null,
            ]))),
        };

        RevalidateFrontend::dispatch($tags)->afterCommit();
    }
}
