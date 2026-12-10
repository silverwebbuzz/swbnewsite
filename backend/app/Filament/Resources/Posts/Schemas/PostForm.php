<?php

namespace App\Filament\Resources\Posts\Schemas;

use App\Filament\Content\ContentForm;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Builder;

class PostForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            Select::make('categories')->relationship('categories', 'name', fn (Builder $query) => $query->where('scope', 'post'))->multiple()->preload(),
            Select::make('tags')->relationship('tags', 'name', fn (Builder $query) => $query->where('scope', 'post'))->multiple()->preload(),
            Select::make('author_profile_id')->label('Author (shown on the article)')->relationship('authorProfile', 'name')->searchable()->preload(),
            TextInput::make('reading_minutes')->label('Reading time (minutes)')->numeric()->minValue(1)->maxValue(120),
        ], '/blog/');
    }
}
