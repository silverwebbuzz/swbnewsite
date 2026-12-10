<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;

/**
 * Tells IndexNow (Bing, Yandex, Seznam, Naver and others; free) that pages were added,
 * changed or removed, so they are recrawled quickly. Only URLs are sent, no visitor data.
 * Runs only when INDEXNOW_KEY is set (production).
 */
class PingIndexNow implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $uniqueFor = 120;

    /**
     * @param  list<string>  $paths  Site-relative paths, e.g. /uae/vat/registration/
     */
    public function __construct(public array $paths) {}

    public function uniqueId(): string
    {
        return md5(implode('|', $this->paths));
    }

    /**
     * @return list<int>
     */
    public function backoff(): array
    {
        return [60, 600];
    }

    public function handle(): void
    {
        $key = (string) config('cms.indexnow.key');
        $site = rtrim((string) config('cms.indexnow.site_url'), '/');

        if ($key === '' || $this->paths === []) {
            return;
        }

        Http::timeout(15)->acceptJson()->post((string) config('cms.indexnow.endpoint'), [
            'host' => parse_url($site, PHP_URL_HOST),
            'key' => $key,
            'keyLocation' => $site.'/indexnow.txt',
            'urlList' => array_map(fn (string $path): string => $site.$path, $this->paths),
        ])->throw();
    }
}
