<?php

namespace App\Support;

use App\Models\Media;
use GdImage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

/**
 * Resized WebP copies of every raster image, written next to the original:
 * media/2026/12/shop-3fa9c1.png → media/2026/12/shop-3fa9c1.w768.webp (and .w480, .w1200, .w1600).
 *
 * All four widths always exist (never upscaled: a small image's copies keep its own size), so the
 * front end can build srcset URLs from the original path alone (frontend/lib/image-loader.ts).
 * Uses GD, because the live server's PHP cannot load imagick.
 * Apache serves them as static files with long-lived cache headers: no image server at runtime.
 */
class MediaVariants
{
    /** Keep in sync with WIDTHS in frontend/lib/image-loader.ts. */
    public const WIDTHS = [480, 768, 1200, 1600];

    /** GD holds the whole image in memory: 50 megapixels fit in the 512 MB set in public/.user.ini. */
    private const MAX_PIXELS = 50_000_000;

    private const RASTER = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

    public static function supports(string $mimeType): bool
    {
        return in_array($mimeType, self::RASTER, true);
    }

    public static function variantPath(string $path, int $width): string
    {
        return preg_replace('/\.[a-z0-9]+$/i', '', $path).'.w'.$width.'.webp';
    }

    /**
     * Writes the copies and records them on the media row. Returns false if the image could not be read.
     */
    public function generate(Media $media): bool
    {
        if (! self::supports($media->mime_type)) {
            return false;
        }

        $disk = Storage::disk($media->disk);

        try {
            $source = $this->read($disk->path($media->path), $media->mime_type);
            $sourceWidth = imagesx($source);
            $sourceHeight = imagesy($source);

            foreach (self::WIDTHS as $width) {
                $copyWidth = min($width, $sourceWidth);
                $copyHeight = max(1, (int) round($sourceHeight * $copyWidth / $sourceWidth));
                $copy = imagecreatetruecolor($copyWidth, $copyHeight);
                imagealphablending($copy, false);
                imagesavealpha($copy, true);
                imagecopyresampled($copy, $source, 0, 0, 0, 0, $copyWidth, $copyHeight, $sourceWidth, $sourceHeight);

                ob_start();
                try {
                    $written = imagewebp($copy, null, 80);
                } finally {
                    $webp = (string) ob_get_clean();
                }

                if (! $written || $webp === '') {
                    throw new RuntimeException('GD could not write WebP.');
                }

                $disk->put(self::variantPath($media->path, $width), $webp);
            }
        } catch (Throwable $e) {
            Log::warning('Media variants failed', ['media' => $media->id, 'error' => $e->getMessage()]);

            return false;
        }

        $media->forceFill(['variants' => self::WIDTHS])->saveQuietly();

        return true;
    }

    /**
     * The image in true colour, turned upright if a phone stored it rotated (EXIF).
     */
    private function read(string $file, string $mimeType): GdImage
    {
        [$width, $height] = getimagesize($file) ?: [0, 0];

        if ($width * $height > self::MAX_PIXELS) {
            throw new RuntimeException("Image too large to resize: {$width}x{$height} pixels.");
        }

        $image = imagecreatefromstring((string) file_get_contents($file));

        if ($image === false) {
            throw new RuntimeException('GD could not read the image.');
        }

        imagepalettetotruecolor($image);
        $orientation = $mimeType === 'image/jpeg' ? (int) ((@exif_read_data($file) ?: [])['Orientation'] ?? 1) : 1;

        // GD turns anticlockwise; the mirrored orientations (2, 4, 5, 7) are flipped afterwards.
        $angle = match ($orientation) {
            3, 4 => 180,
            5, 6 => 270,
            7, 8 => 90,
            default => 0,
        };

        if ($angle !== 0) {
            $image = imagerotate($image, $angle, 0);
        }

        if (in_array($orientation, [2, 4, 5, 7], true)) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        }

        return $image;
    }

    public function delete(Media $media): void
    {
        $disk = Storage::disk($media->disk);

        foreach ($media->variants ?? [] as $width) {
            $disk->delete(self::variantPath($media->path, (int) $width));
        }
    }

    /**
     * srcset for images inside rich text (they do not pass through the front end's image loader).
     */
    public static function srcset(Media $media): ?string
    {
        if (empty($media->variants)) {
            return null;
        }

        $entries = [];

        foreach ($media->variants as $variant) {
            $actual = min((int) $variant, (int) ($media->width ?: $variant));
            $entries[$actual] ??= '/'.self::variantPath($media->path, (int) $variant).' '.$actual.'w';
        }

        return implode(', ', $entries);
    }
}
