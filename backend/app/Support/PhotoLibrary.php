<?php

namespace App\Support;

use App\Models\Media;
use JsonException;
use RuntimeException;

/**
 * Named photos used by the page builders, listed in database/seeders/data/photos.json.
 *
 * Each entry is either a photo already in the media library ("file": its path) or one to import
 * from Wikimedia Commons ("source": the file page URL), with its alt text and a readable name.
 * `php artisan cms:photos` imports the missing ones; page specs then refer to photos by key.
 * A key whose photo is not in the library yet resolves to null, so the page is built without it.
 */
class PhotoLibrary
{
    /** @var array<string, array{source?: string, file?: string, alt: string, name?: string}> */
    private array $entries;

    /** @var array<string, int|null> */
    private array $resolved = [];

    /**
     * @throws JsonException
     */
    public function __construct(?string $file = null)
    {
        $file ??= database_path('seeders/data/photos.json');
        $this->entries = is_file($file) ? json_decode((string) file_get_contents($file), true, flags: JSON_THROW_ON_ERROR) : [];
    }

    /**
     * @return array<string, array{source?: string, file?: string, alt: string, name?: string}>
     */
    public function entries(): array
    {
        return $this->entries;
    }

    /**
     * Media id of a named photo, or null when it has not been imported.
     */
    public function id(?string $key): ?int
    {
        if ($key === null || $key === '') {
            return null;
        }

        if (array_key_exists($key, $this->resolved)) {
            return $this->resolved[$key];
        }

        $entry = $this->entries[$key] ?? throw new RuntimeException("Photo \"{$key}\" is not listed in photos.json.");

        return $this->resolved[$key] = $this->find($entry)?->id;
    }

    /**
     * @param  array{source?: string, file?: string}  $entry
     */
    public function find(array $entry): ?Media
    {
        if (isset($entry['file'])) {
            return Media::query()->where('path', $entry['file'])->first();
        }

        return isset($entry['source']) ? Media::query()->where('legacy_url', $entry['source'])->first() : null;
    }
}
