<?php

namespace App\Jobs;

use App\Http\Controllers\Api\V1\ContentController;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Asks the Next.js server to drop cached pages after content changes.
 * Tags: "site" (settings, menus), "paths" (the URL list), "page:/path/" (one page).
 */
class RevalidateFrontend implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $uniqueFor = 10;

    /**
     * @param  list<string>  $tags
     */
    public function __construct(public array $tags) {}

    public function uniqueId(): string
    {
        return md5(implode('|', $this->tags));
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [5, 30];
    }

    public function handle(): void
    {
        // The CMS's own cached sitemap list goes first, so the site rebuilds from fresh data.
        if (in_array('sitemap', $this->tags, true)) {
            Cache::forget(ContentController::SITEMAP_CACHE_KEY);
        }

        $secret = config('cms.frontend_revalidate_secret');

        if (! $secret) {
            Log::warning('Frontend revalidation skipped: FRONTEND_REVALIDATE_SECRET is not set.');

            return;
        }

        Http::timeout(10)
            ->withHeaders(['x-revalidate-secret' => $secret])
            ->post(rtrim((string) config('cms.frontend_internal_url'), '/').'/revalidate/', ['tags' => $this->tags])
            ->throw();
    }
}
