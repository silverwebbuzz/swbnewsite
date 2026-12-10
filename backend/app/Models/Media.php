<?php

namespace App\Models;

use App\Support\MediaVariants;
use Database\Factories\MediaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

/**
 * Uploaded file. Stored on the public disk under media/{yyyy}/{mm}/ and
 * served by nginx at /media/... with long-lived cache headers.
 */
#[Fillable(['disk', 'path', 'filename', 'mime_type', 'size', 'sha256', 'width', 'height', 'variants', 'alt', 'title', 'caption', 'legacy_url', 'uploaded_by'])]
class Media extends Model
{
    /** @use HasFactory<MediaFactory> */
    use HasFactory;

    protected $table = 'media';

    protected static function booted(): void
    {
        static::deleted(function (self $media): void {
            Storage::disk($media->disk)->delete($media->path);
            app(MediaVariants::class)->delete($media);
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['variants' => 'array'];
    }

    /**
     * Public URL path, e.g. /media/2026/12/shopify-store-3fa9c1.webp.
     */
    public function url(): string
    {
        return '/'.ltrim($this->path, '/');
    }

    public function isImage(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }

    /**
     * Shape used by the front end (ImageRef).
     *
     * @return array{src: string, alt: string, width: int|null, height: int|null}
     */
    public function toImageRef(): array
    {
        return ['src' => $this->url(), 'alt' => $this->alt, 'width' => $this->width, 'height' => $this->height];
    }
}
