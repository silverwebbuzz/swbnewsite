<?php

namespace App\Filament\Resources\CaseStudies\Schemas;

use App\Filament\Content\ContentForm;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class CaseStudyForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            TextInput::make('client')->maxLength(200),
            TextInput::make('industry')->maxLength(120),
            TagsInput::make('technologies'),
            TextInput::make('website_url')->label('Live website')->url()->maxLength(300),
        ], '/case-study/');
    }
}
