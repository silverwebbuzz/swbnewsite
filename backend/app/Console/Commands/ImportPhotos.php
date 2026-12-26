<?php

namespace App\Console\Commands;

use App\Models\Media;
use App\Support\MediaVariants;
use App\Support\PhotoLibrary;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Imports the photos listed in database/seeders/data/photos.json from Wikimedia Commons into the
 * media library (2400 px wide, with the usual WebP copies). Only CC0 and public-domain files are
 * accepted; the licence is kept as the caption. Photos already in the library are skipped.
 */
#[Signature('cms:photos
    {--only=* : Limit to these photo keys}
    {--dry-run : Report what would be imported without downloading}')]
#[Description('Import the page photos listed in photos.json from Wikimedia Commons')]
class ImportPhotos extends Command
{
    private const API = 'https://commons.wikimedia.org/w/api.php';

    private const USER_AGENT = 'swb-cms/1.0 (media import)';

    private const WIDTH = 2400;

    private const FALLBACK_WIDTH = 1920;

    public function handle(PhotoLibrary $library, MediaVariants $variants): int
    {
        $only = $this->option('only');
        $counts = ['imported' => 0, 'present' => 0, 'failed' => 0];

        foreach ($library->entries() as $key => $entry) {
            if ($only && ! in_array($key, $only, true)) {
                continue;
            }

            if ($library->find($entry)) {
                $counts['present']++;

                continue;
            }

            if (! isset($entry['source'])) {
                $this->components->error("{$key}: {$entry['file']} is not in the media library.");
                $counts['failed']++;

                continue;
            }

            if ($this->option('dry-run')) {
                $this->line("  would import {$key}: {$entry['source']}");
                $counts['imported']++;

                continue;
            }

            try {
                $media = $this->import($key, $entry, $variants);
                $this->line("  {$key}: {$media->path}");
                $counts['imported']++;
                sleep(3);
            } catch (RuntimeException|HttpClientException $e) {
                $this->components->error("{$key}: {$e->getMessage()}");
                $counts['failed']++;
            }
        }

        foreach ($counts as $label => $count) {
            $this->components->twoColumnDetail(Str::ucfirst($label), (string) $count);
        }

        return $counts['failed'] ? self::FAILURE : self::SUCCESS;
    }

    /**
     * @return array<string, mixed>
     */
    private function imageInfo(string $title, int $width): array
    {
        $pages = $this->http()->get(self::API, [
            'action' => 'query', 'format' => 'json', 'titles' => $title, 'prop' => 'imageinfo',
            'iiprop' => 'url|mime|extmetadata', 'iiextmetadatafilter' => 'LicenseShortName', 'iiurlwidth' => $width,
        ])->throw()->json('query.pages');

        return collect($pages)->first()['imageinfo'][0] ?? throw new RuntimeException('not found on Commons');
    }

    /**
     * Commons answers 429 when asked too fast: wait longer after each refusal.
     */
    private function http(): PendingRequest
    {
        return Http::withUserAgent(self::USER_AGENT)->retry(5, fn (int $attempt): int => $attempt * 15000);
    }

    /**
     * @param  array{source: string, alt: string, name?: string, width?: int}  $entry
     */
    private function import(string $key, array $entry, MediaVariants $variants): Media
    {
        $title = 'File:'.str_replace('_', ' ', rawurldecode(Str::after($entry['source'], '/wiki/File:')));
        $info = $this->imageInfo($title, $entry['width'] ?? self::WIDTH);
        $licence = trim(strip_tags($info['extmetadata']['LicenseShortName']['value'] ?? ''));

        if (! preg_match('/^(CC0|Public domain|PD)/i', $licence)) {
            throw new RuntimeException("licence \"{$licence}\" is not CC0 or public domain");
        }

        // A width close to the original returns the original file, which Commons throttles for
        // scripts; its standard 1920 px thumbnail is served from the cache instead.
        if (! str_contains((string) ($info['thumburl'] ?? ''), '/thumb/')) {
            $info = $this->imageInfo($title, self::FALLBACK_WIDTH);
        }

        $body = $this->http()->timeout(120)->get($info['thumburl'] ?? $info['url'])->throw()->body();
        $size = @getimagesizefromstring($body) ?: throw new RuntimeException('download is not an image');
        $hash = hash('sha256', $body);

        if ($existing = Media::query()->where('sha256', $hash)->first()) {
            $existing->forceFill(['legacy_url' => $entry['source']])->save();

            return $existing;
        }

        $path = 'media/'.now()->format('Y/m').'/'.Str::slug($entry['name'] ?? $key).'-'.substr($hash, 0, 6).'.jpg';
        Storage::disk('public')->put($path, $body);

        $media = Media::query()->create([
            'disk' => 'public',
            'path' => $path,
            'filename' => basename($path),
            'mime_type' => $size['mime'],
            'size' => strlen($body),
            'sha256' => $hash,
            'width' => $size[0],
            'height' => $size[1],
            'alt' => $entry['alt'],
            'caption' => Str::limit($licence, 80, '').', via Wikimedia Commons ('.$entry['source'].')',
            'legacy_url' => $entry['source'],
        ]);

        $variants->generate($media);

        return $media;
    }
}
