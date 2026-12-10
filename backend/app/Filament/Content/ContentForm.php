<?php

namespace App\Filament\Content;

use App\Enums\ContentStatus;
use App\Filament\Blocks\BlockBuilder;
use App\Models\Media;
use App\Support\Paths;
use Closure;
use Filament\Forms\Components\DateTimePicker;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Group;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Edit form shared by every routable type (pages, posts, case studies, Q&A):
 * content and page sections on the left, publishing and SEO on the right.
 */
class ContentForm
{
    /**
     * @param  list<mixed>  $detailFields  type-specific fields shown under the title
     * @param  string  $pathPrefix  suggested start of new paths, e.g. "/blog/"
     */
    public static function configure(Schema $schema, array $detailFields = [], string $pathPrefix = '/'): Schema
    {
        return $schema->columns(3)->components([
            Group::make([
                Section::make('Content')->schema([
                    TextInput::make('title')->required()->maxLength(200)->live(onBlur: true)
                        ->afterStateUpdated(function (Get $get, Set $set, ?string $state, string $operation) use ($pathPrefix): void {
                            if ($operation === 'create' && blank($get('path'))) {
                                $set('path', $pathPrefix.Str::slug((string) $state).'/');
                            }
                        }),
                    TextInput::make('path')->required()->maxLength(300)->prefix('silverwebbuzz.com')
                        ->helperText('The page URL. Starts and ends with "/". Changing it on a live page breaks old links.')
                        ->rule(fn (?Model $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                            if (! preg_match('#^/[a-z0-9/_-]*$#i', Paths::normalize((string) $value))) {
                                $fail('Use only letters, numbers, dashes and slashes.');
                            } elseif (Paths::isTaken((string) $value, $record)) {
                                $fail('Another page already uses this URL.');
                            }
                        }),
                    ...$detailFields,
                    Textarea::make('excerpt')->label('Summary')->rows(2)->maxLength(500)->helperText('Used on listing cards and as the fallback search description.'),
                ]),
                BlockBuilder::make(),
            ])->columnSpan(2),

            Group::make([
                Section::make('Publishing')->schema([
                    Select::make('status')->options(ContentStatus::options())->default(ContentStatus::Draft->value)->required()->native(false),
                    DateTimePicker::make('published_at')->label('Publish date')->native(false)->seconds(false)
                        ->helperText('A future date schedules the page.'),
                    Toggle::make('show_in_sitemap')->label('Include in sitemap')->default(true),
                    Select::make('featured_media_id')->label('Featured image')->relationship('featuredMedia', 'alt')->searchable()->preload(false),
                ]),
                Section::make('Search and sharing')->statePath('seo')->schema([
                    TextInput::make('title')->label('SEO title')->maxLength(70)
                        ->helperText(fn (?string $state): string => strlen((string) $state).'/60 characters. Leave empty to use the page title.')->live(onBlur: true),
                    Textarea::make('description')->label('Meta description')->rows(3)->maxLength(200)
                        ->helperText(fn (?string $state): string => strlen((string) $state).'/155 characters.')->live(onBlur: true),
                    TextInput::make('canonical')->label('Canonical URL')->url()->helperText('Only if this page copies another one.'),
                    Select::make('og_image_id')->label('Social image')->options(fn (): array => Media::query()->where('mime_type', 'like', 'image/%')->latest()->limit(200)->pluck('alt', 'id')->all())->searchable(),
                    Toggle::make('noindex')->label('Hide from search engines (noindex)'),
                ])->collapsible(),
            ])->columnSpan(1),
        ]);
    }
}
