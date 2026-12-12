<?php

namespace App\Console\Commands;

use App\Jobs\RevalidateFrontend;
use App\Models\Page;
use App\Observers\ContentObserver;
use App\Support\ContentChecksum;
use App\Support\It\ItPageBuilder;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

/**
 * Rebuilds the imported IT service pages from database/seeders/data/it/*.json in the structured layout.
 *
 * Never overwrites a person's edits. A page is rebuilt only when:
 *  - it was imported and no signed-in user has changed it since (system fixes do not count), or
 *  - this command built it and its content still matches the checksum stored then.
 * The page's previous content is kept as a revision, so it can be restored in the admin.
 */
#[Signature('cms:it-pages
    {--only=* : Limit to these paths, e.g. /services/react-js-development/}
    {--dry-run : Report what would happen without writing anything}')]
#[Description('Rebuild the IT service, hire, app and package pages from their specs')]
class BuildItPages extends Command
{
    public function handle(): int
    {
        $builder = new ItPageBuilder;
        $paths = $this->option('only') ?: $builder->paths();
        $dryRun = (bool) $this->option('dry-run');
        $report = ['rebuilt' => [], 'skipped' => []];

        ContentObserver::$muted = true;

        try {
            foreach ($paths as $path) {
                $page = Page::query()->where('path', $path)->first();

                if (! $page) {
                    $report['skipped'][] = $path.' (no such page)';

                    continue;
                }

                $attributes = $builder->build($path, ['title' => $page->title, 'seo' => $page->seo]);
                $checksum = ContentChecksum::make($attributes);

                if (! $this->isUntouched($page)) {
                    $report['skipped'][] = $path.' (edited in the admin)';

                    continue;
                }
                if (($page->legacy['checksum'] ?? null) === $checksum && ($page->legacy['source'] ?? null) === 'it-pages') {
                    $report['skipped'][] = $path.' (already up to date)';

                    continue;
                }

                $report['rebuilt'][] = $path;

                if ($dryRun) {
                    continue;
                }

                $page->fill([
                    ...$attributes,
                    'legacy' => [
                        ...array_diff_key($page->legacy ?? [], ['checksum' => true]),
                        'source' => 'it-pages',
                        'built_at' => now()->toAtomString(),
                        'checksum' => $checksum,
                    ],
                ]);
                $page->save();
            }
        } finally {
            ContentObserver::$muted = false;
        }

        if (! $dryRun && $report['rebuilt']) {
            RevalidateFrontend::dispatch(['pages', 'paths', 'sitemap']);
        }

        $this->components->twoColumnDetail('<fg=green>Rebuilt</>', (string) count($report['rebuilt']));
        $this->components->twoColumnDetail('Skipped', (string) count($report['skipped']));

        if ($this->output->isVerbose()) {
            foreach ($report as $key => $lines) {
                foreach ($lines as $line) {
                    $this->line("  {$key}: {$line}");
                }
            }
        }

        if ($dryRun) {
            $this->components->info('Dry run: nothing was written.');
        }

        return self::SUCCESS;
    }

    /**
     * True when no person has changed the page since it was imported or last built here.
     */
    private function isUntouched(Page $page): bool
    {
        $legacy = $page->legacy ?? [];

        if (($legacy['source'] ?? null) === 'it-pages') {
            return ($legacy['checksum'] ?? null) === ContentChecksum::make($page->only(['title', 'seo', 'blocks']));
        }

        if (! isset($legacy['imported_at'])) {
            return false;
        }

        return ! $page->revisions()
            ->whereNotNull('user_id')
            ->where('created_at', '>=', Carbon::parse($legacy['imported_at']))
            ->exists();
    }
}
