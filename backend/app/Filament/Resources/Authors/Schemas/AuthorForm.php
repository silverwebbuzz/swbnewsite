<?php

namespace App\Filament\Resources\Authors\Schemas;

use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;
use Illuminate\Support\Str;

class AuthorForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')->required()->maxLength(120)->live(onBlur: true)
                    ->afterStateUpdated(function (Set $set, ?string $state, string $operation): void {
                        if ($operation === 'create') {
                            $set('slug', Str::slug((string) $state));
                        }
                    }),
                TextInput::make('slug')->required()->alphaDash()->maxLength(120)->unique(ignoreRecord: true),
                TextInput::make('job_title')->label('Role')->maxLength(120)->placeholder('Co-founder and CEO'),
                Select::make('photo_media_id')->label('Photo')->relationship('photo', 'alt')->searchable(),
                Textarea::make('bio')->label('Short bio (shown under each article)')->rows(4)->maxLength(600)->columnSpanFull(),
                Repeater::make('links')->label('Profile links (LinkedIn, GitHub …)')
                    ->schema([TextInput::make('label')->required()->maxLength(40), TextInput::make('url')->required()->url()->maxLength(300)])
                    ->columns(2)->defaultItems(0)->columnSpanFull(),
            ]);
    }
}
