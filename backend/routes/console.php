<?php

use App\Jobs\RevalidateFrontend;
use App\Models\CaseStudy;
use App\Models\NotFoundHit;
use App\Models\Page;
use App\Models\Post;
use App\Models\Question;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Keep the 404 log small: drop entries not seen for 90 days, then cap the table size.
Schedule::call(function (): void {
    NotFoundHit::query()->where('last_seen_at', '<', now()->subDays(90))->delete();
    $cutoff = NotFoundHit::query()->orderByDesc('last_seen_at')->skip(NotFoundHit::MAX_ROWS)->value('last_seen_at');
    if ($cutoff) {
        NotFoundHit::query()->where('last_seen_at', '<=', $cutoff)->delete();
    }
})->daily()->name('prune-404-log');

// Data retention promised in the privacy policy: old enquiries (Lead::prunable) and the activity log (365 days).
Schedule::command('model:prune')->daily()->name('prune-models');
Schedule::command('activitylog:clean --force')->daily()->name('prune-activity-log');

// Scheduled publishing: when a page, post, case study or Q&A reaches its publish time, refresh the
// site so it appears in pages, listings and the sitemap (saving it in the admin did that earlier).
Schedule::call(function (): void {
    $since = Cache::get('scheduled-publish:checked-at', now()->subMinutes(10));
    $now = now();
    $paths = collect([Page::class, Post::class, CaseStudy::class, Question::class])
        ->flatMap(fn (string $class) => $class::query()->published()->whereBetween('published_at', [$since, $now])->pluck('path'))
        ->all();
    Cache::forever('scheduled-publish:checked-at', $now);

    if ($paths !== []) {
        RevalidateFrontend::dispatch(['pages', 'paths', 'sitemap', ...array_map(fn (string $path): string => 'page:'.$path, $paths)]);
    }
})->everyMinute()->name('scheduled-publish')->withoutOverlapping();
