<?php

namespace App\Support;

use App\Models\Media;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Imagick;
use Throwable;

/**
 * Resized WebP copies of every raster image, written next to the original:
 * media/2026/12/shop-3fa9c1.png → media/2026/12/shop-3fa9c1.w768.webp (and .w480, .w1200, .w1600).
 *
 * All four widths always exist (never upscaled: a small image's copies keep its own size), so the
 * front end can build srcset URLs from the original path alone (frontend/lib/image-loader.ts).
 * nginx serves them as static files with long-lived cache headers: no image server at runtime.
 */
class MediaVariants
{
    /** Keep in sync with WIDTHS in frontend/lib/image-loader.ts. */
    public const WIDTHS = [480, 768, 1200, 1600];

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
            $source = new Imagick($disk->path($media->path));
            $source->autoOrient();
            $source->stripImage();

            foreach (self::WIDTHS as $width) {
                $copy = clone $source;

                if ($copy->getImageWidth() > $width) {
                    $copy->resizeImage($width, 0, Imagick::FILTER_LANCZOS, 1);
                }

                $copy->setImageFormat('webp');
                $copy->setImageCompressionQuality(80);
                $copy->setOption('webp:method', '4');
                $disk->put(self::variantPath($media->path, $width), $copy->getImagesBlob());
                $copy->clear();
            }

            $source->clear();
        } catch (Throwable $e) {
            Log::warning('Media variants failed', ['media' => $media->id, 'error' => $e->getMessage()]);

            return false;
        }

        $media->forceFill(['variants' => self::WIDTHS])->saveQuietly();

        return true;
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
