<?php

namespace App\Console\Commands;

use App\Jobs\RevalidateFrontend;
use App\Observers\ContentObserver;
use App\Support\Import\LegacyContentImporter;
use App\Support\Import\LegacyHtmlCleaner;
use App\Support\Import\LegacyMediaImporter;
use App\Support\Import\LegacySource;
use App\Support\MediaVariants;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

/**
 * Phase 4: brings the kept content of the old WordPress site into the CMS.
 * Never overwrites: existing paths are skipped (see LegacyContentImporter for --refresh).
 */
#[Signature('cms:import-legacy
    {--only=* : Limit to some steps: taxonomies, posts, questions, case-studies, pages, listings, authors}
    {--limit= : Import at most this many records per step (for trying it out)}
    {--source= : Crawl folder (default: config cms.import.path)}
    {--refresh : Re-import records nobody has edited since their import}
    {--dry-run : Report what would happen without writing anything}')]
#[Description('Import kept pages, posts, case studies, Q&A, categories and media from the old site crawl')]
class ImportLegacyContent extends Command
{
    private const STEPS = ['taxonomies', 'posts', 'questions', 'case-studies', 'pages', 'listings', 'authors'];

    public function handle(MediaVariants $variants, LegacyHtmlCleaner $cleaner): int
    {
        $steps = $this->option('only') ?: self::STEPS;

        if ($unknown = array_diff($steps, self::STEPS)) {
            $this->components->error('Unknown step: '.implode(', ', $unknown).'. Use: '.implode(', ', self::STEPS));

            return self::FAILURE;
        }

        try {
            $source = new LegacySource((string) ($this->option('source') ?: config('cms.import.path')));
        } catch (RuntimeException $e) {
            $this->components->error($e->getMessage());

            return self::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $limit = $this->option('limit') !== null ? (int) $this->option('limit') : null;
        $media = new LegacyMediaImporter($source, $variants, $dryRun);
        $importer = new LegacyContentImporter($source, $media, $cleaner, $dryRun, (bool) $this->option('refresh'));

        ContentObserver::$muted = true;

        try {
            foreach (array_values(array_intersect(self::STEPS, $steps)) as $step) {
                $this->components->task(ucfirst(str_replace('-', ' ', $step)), fn () => match ($step) {
                    'taxonomies' => $importer->importTaxonomies(),
                    'posts' => $importer->importPosts($limit),
                    'questions' => $importer->importQuestions($limit),
                    'case-studies' => $importer->importCaseStudies($limit),
                    'pages' => $importer->importPages($limit),
                    'listings' => $importer->importListings(),
                    'authors' => $importer->importAuthors(),
                });
            }
        } finally {
            ContentObserver::$muted = false;
        }

        if (! $dryRun) {
            RevalidateFrontend::dispatch(['site', 'pages', 'paths', 'sitemap']);
        }

        $report = $importer->report;
        $this->newLine();
        $this->components->twoColumnDetail('<fg=green>Created</>', (string) count($report['created']));
        $this->components->twoColumnDetail('Refreshed', (string) count($report['refreshed']));
        $this->components->twoColumnDetail('Skipped (already there)', (string) count($report['skipped']));
        $this->components->twoColumnDetail('Media files added', (string) $media->created);
        $this->components->twoColumnDetail('Images not in the crawl (removed from content)', (string) $media->missing);

        if ($this->output->isVerbose()) {
            foreach (['created', 'refreshed', 'skipped'] as $key) {
                foreach ($report[$key] as $line) {
                    $this->line("  {$key}: {$line}");
                }
            }
        }

        if ($report['emptyArchives'] !== []) {
            $this->components->twoColumnDetail('Archives with no posts (not created, 410 on the site)', (string) count($report['emptyArchives']));
            if ($this->output->isVerbose()) {
                foreach ($report['emptyArchives'] as $path) {
                    $this->line("  empty archive: {$path}");
                }
            }
        }

        foreach (array_unique($report['notes']) as $note) {
            $this->components->warn($note);
        }

        if ($dryRun) {
            $this->components->info('Dry run: nothing was written.');
        }

        return self::SUCCESS;
    }
}
