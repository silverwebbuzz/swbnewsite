<?php

namespace App\Console\Commands;

use App\Enums\ContentStatus;
use App\Enums\PageKind;
use App\Jobs\RevalidateFrontend;
use App\Models\Page;
use App\Observers\ContentObserver;
use App\Support\ContentChecksum;
use App\Support\Paths;
use App\Support\Uae\UaePageBuilder;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * Phase 5: creates the UAE service pages from database/seeders/data/uae/*.json.
 *
 * Never overwrites edits: a page that already exists is skipped, and --refresh only
 * rebuilds pages whose content still matches what this command last wrote.
 */
#[Signature('cms:uae-pages
    {--only=* : Limit to these paths, e.g. /uae/vat/registration/}
    {--refresh : Rebuild pages nobody has edited since they were created}
    {--dry-run : Report what would happen without writing anything}')]
#[Description('Create the UAE company setup, visa, tax and compliance pages')]
class BuildUaePages extends Command
{
    public function handle(): int
    {
        $builder = new UaePageBuilder;
        $paths = $this->option('only') ?: $builder->paths();
        $dryRun = (bool) $this->option('dry-run');
        $report = ['created' => [], 'refreshed' => [], 'skipped' => []];

        ContentObserver::$muted = true;

        try {
            foreach ($paths as $path) {
                $attributes = [...$builder->build($path), 'kind' => PageKind::Uae];
                $checksum = ContentChecksum::make($attributes);
                $page = Page::query()->where('path', $path)->first();

                if ($page) {
                    $stored = $page->legacy['checksum'] ?? null;
                    $unchanged = $stored !== null && $stored === ContentChecksum::make($page->only(array_keys($attributes)));

                    if (! $this->option('refresh') || ! $unchanged) {
                        $report['skipped'][] = $path.($this->option('refresh') && $stored ? ' (edited in the admin)' : '');

                        continue;
                    }
                    if ($stored === $checksum) {
                        $report['skipped'][] = $path.' (already up to date)';

                        continue;
                    }
                } elseif (Paths::isTaken($path)) {
                    $report['skipped'][] = $path.' (path used by another record)';

                    continue;
                }

                $report[$page ? 'refreshed' : 'created'][] = $path;

                if ($dryRun) {
                    continue;
                }

                $page ??= new Page(['path' => $path, 'status' => ContentStatus::Published, 'published_at' => now(), 'show_in_sitemap' => true]);
                $page->fill([...$attributes, 'legacy' => ['source' => 'uae-pages', 'built_at' => now()->toAtomString(), 'checksum' => $checksum]]);
                $page->save();
            }
        } finally {
            ContentObserver::$muted = false;
        }

        if (! $dryRun && ($report['created'] || $report['refreshed'])) {
            RevalidateFrontend::dispatch(['pages', 'paths', 'sitemap']);
        }

        $this->components->twoColumnDetail('<fg=green>Created</>', (string) count($report['created']));
        $this->components->twoColumnDetail('Refreshed', (string) count($report['refreshed']));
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
}
