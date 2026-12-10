<?php

namespace App\Filament\Resources\Questions\Schemas;

use App\Filament\Content\ContentForm;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class QuestionForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            TextInput::make('topic')->maxLength(120),
            Select::make('author_profile_id')->label('Author (shown on the article)')->relationship('authorProfile', 'name')->searchable()->preload(),
        ], '/qanda/');
    }
}
