<?php

namespace App\Filament\Resources\Pages\Schemas;

use App\Enums\PageKind;
use App\Filament\Content\ContentForm;
use Filament\Forms\Components\Select;
use Filament\Schemas\Schema;

class PageForm
{
    public static function configure(Schema $schema): Schema
    {
        return ContentForm::configure($schema, [
            Select::make('kind')->label('Page type')->options(PageKind::options())->default(PageKind::Page->value)->required()->native(false),
        ], '/');
    }
}
