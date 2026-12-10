<?php

namespace App\Filament\Resources\Media\Pages;

use App\Filament\Resources\Media\MediaResource;
use App\Support\MediaVariants;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Support\Facades\Storage;

class CreateMedia extends CreateRecord
{
    protected static string $resource = MediaResource::class;

    /**
     * Records the stored file's facts (type, size, pixel size) alongside the upload.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeCreate(array $data): array
    {
        $disk = Storage::disk('public');
        $path = (string) $data['path'];
        $size = @getimagesize($disk->path($path)) ?: [null, null];

        return [
            ...$data,
            'disk' => 'public',
            'filename' => basename($path),
            'mime_type' => (string) $disk->mimeType($path),
            'size' => $disk->size($path),
            'width' => $size[0],
            'height' => $size[1],
            'sha256' => hash_file('sha256', $disk->path($path)),
            'uploaded_by' => auth()->id(),
        ];
    }

    /**
     * Resized WebP copies for the front end's srcset.
     */
    protected function afterCreate(): void
    {
        app(MediaVariants::class)->generate($this->record);
    }
}
