<?php

namespace App\Filament\Resources\CaseStudies\Schemas;

use App\Filament\Content\ContentForm;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Builder;

class CaseStudyForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            TextInput::make('client')->maxLength(200),
            TextInput::make('industry')->maxLength(120),
            TagsInput::make('technologies'),
            TextInput::make('website_url')->label('Live website')->url()->maxLength(300),
            Select::make('categories')->relationship('categories', 'name', fn (Builder $query) => $query->where('scope', 'case_study'))->multiple()->preload(),
            Select::make('tags')->relationship('tags', 'name', fn (Builder $query) => $query->where('scope', 'case_study'))->multiple()->preload(),
            Repeater::make('facts')->label('Project facts (team, duration, country …)')
                ->schema([TextInput::make('label')->required()->maxLength(40), TextInput::make('value')->required()->maxLength(120)])
                ->columns(2)->defaultItems(0)->reorderableWithButtons()->columnSpanFull(),
        ], '/case-study/');
    }
}
