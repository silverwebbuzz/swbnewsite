<?php

namespace App\Filament\Resources\Media\Schemas;

use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Illuminate\Support\Str;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;

/**
 * Upload: images (JPEG, PNG, WebP, AVIF, GIF) and PDFs up to 10 MB. SVG is refused because it can carry scripts.
 * Files are stored as media/{yyyy}/{mm}/{alt-text-slug}-{hash6}.{ext}: readable, unique and cache-safe.
 */
class MediaForm
{
    public const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'application/pdf'];

    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('alt')->label('Alt text (describes the image)')->required()->maxLength(250)->live(onBlur: true)
                    ->helperText('Required for accessibility and SEO. Also used for the file name.'),
                FileUpload::make('path')->label('File')->required()
                    ->disk('public')->directory(fn (): string => 'media/'.now()->format('Y/m'))->visibility('public')
                    ->acceptedFileTypes(self::ACCEPTED)->maxSize(10240)
                    ->image()->imageEditor()
                    ->getUploadedFileNameForStorageUsing(fn (TemporaryUploadedFile $file, Get $get): string => Str::limit(Str::slug((string) ($get('alt') ?: pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME))), 80, '')
                        .'-'.substr((string) md5_file($file->getRealPath()), 0, 6).'.'.strtolower($file->guessExtension() ?: $file->getClientOriginalExtension()))
                    ->disabled(fn (string $operation): bool => $operation === 'edit')
                    ->dehydrated(fn (string $operation): bool => $operation === 'create')
                    ->columnSpanFull(),
                TextInput::make('title')->maxLength(250),
                Textarea::make('caption')->rows(2)->maxLength(500),
            ]);
    }
}
