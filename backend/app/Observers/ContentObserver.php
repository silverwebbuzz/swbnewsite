<?php

namespace App\Observers;

use App\Jobs\RevalidateFrontend;
use App\Models\Form;
use App\Models\Menu;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Model;

/**
 * Refreshes the front end whenever published content, menus, settings or forms change.
 */
class ContentObserver
{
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
        $tags = match (true) {
            $model instanceof Menu, $model instanceof Setting => ['site'],
            $model instanceof Form => ['pages'],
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
