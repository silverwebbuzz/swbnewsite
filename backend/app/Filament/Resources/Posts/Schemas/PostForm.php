<?php

namespace App\Filament\Resources\Posts\Schemas;

use App\Filament\Content\ContentForm;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class PostForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            Select::make('categories')->relationship('categories', 'name')->multiple()->preload(),
            Select::make('tags')->relationship('tags', 'name')->multiple()->preload(),
            TextInput::make('reading_minutes')->label('Reading time (minutes)')->numeric()->minValue(1)->maxValue(120),
        ], '/blog/');
    }
}
