<?php

namespace App\Support\Import;

use App\Models\Media;
use App\Support\MediaVariants;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Copies files from the crawl into the media library under the new /media paths:
 * media/{yyyy}/{mm}/{readable-name}-{hash6}.{ext}, keeping the original upload month.
 *
 * One record per original upload: WordPress size variants (-1024x576) and identical files
 * uploaded twice resolve to the same record. Re-running is safe (looked up by legacy URL, then hash).
 */
class LegacyMediaImporter
{
    /** @var array<string, Media|null> */
    private array $resolved = [];

    public int $created = 0;

    public int $missing = 0;

    public function __construct(private LegacySource $source, private MediaVariants $variants, private bool $dryRun = false) {}

    public function import(string $url, string $alt = ''): ?Media
    {
        $item = $this->source->mediaItem($url);

        if ($item === null || empty($item['ok']) || ! is_file($this->source->mediaFile($item))) {
            $this->missing++;

            return null;
        }

        return $this->resolved[$item['url']] ??= $this->store($item, $alt);
    }

    /**
     * @param  array<string, mixed>  $item
     */
    private function store(array $item, string $alt): ?Media
    {
        $existing = Media::query()->where('legacy_url', $item['url'])->first()
            ?? Media::query()->where('sha256', $item['sha256'])->first();

        if ($existing) {
            return $existing;
        }

        if ($this->dryRun) {
            $this->created++;

            return null;
        }

        $file = $this->source->mediaFile($item);
        $extension = strtolower(pathinfo($file, PATHINFO_EXTENSION)) ?: 'bin';
        $name = preg_replace('/(-\d+x\d+|-scaled|-\d+)$/', '', pathinfo($file, PATHINFO_FILENAME)) ?: 'file';
        $month = preg_match('#/uploads/(\d{4})/(\d{2})/#', (string) $item['url'], $m) ? "{$m[1]}/{$m[2]}"
            : Carbon::parse($item['uploadedAt'] ?? 'now')->format('Y/m');
        $path = 'media/'.$month.'/'.Str::limit(Str::slug($name), 80, '').'-'.substr((string) $item['sha256'], 0, 6).'.'.$extension;

        Storage::disk('public')->put($path, (string) file_get_contents($file));

        $media = Media::query()->create([
            'disk' => 'public',
            'path' => $path,
            'filename' => basename($path),
            'mime_type' => (string) ($item['contentType'] ?? $item['mimeType'] ?? 'application/octet-stream'),
            'size' => (int) ($item['bytes'] ?? filesize($file)),
            'sha256' => $item['sha256'],
            'width' => $item['width'] ?? $item['libraryWidth'] ?? null,
            'height' => $item['height'] ?? $item['libraryHeight'] ?? null,
            'alt' => Str::limit(trim((string) (($item['alt'] ?? '') ?: $alt ?: ($item['title'] ?? ''))) ?: Str::headline($name), 250, ''),
            'title' => filled($item['title'] ?? null) ? Str::limit((string) $item['title'], 250, '') : null,
            'caption' => filled($item['caption'] ?? null) ? Str::limit(strip_tags((string) $item['caption']), 500, '') : null,
            'legacy_url' => $item['url'],
        ]);

        $this->variants->generate($media);
        $this->created++;

        return $media;
    }

    /**
     * The image as it goes into imported rich text: WebP copy and srcset when available.
     *
     * @return array{src: string, srcset: ?string, width: ?int, height: ?int, alt: string}|null
     */
    public function inlineImage(string $src, string $alt): ?array
    {
        $media = $this->import($src, $alt);

        if ($media === null) {
            return null;
        }

        $useVariant = ! empty($media->variants);

        return [
            'src' => $useVariant ? '/'.MediaVariants::variantPath($media->path, 1200) : $media->url(),
            'srcset' => MediaVariants::srcset($media),
            'width' => $media->width,
            'height' => $media->height,
            'alt' => $alt !== '' ? $alt : (string) $media->alt,
        ];
    }
}
