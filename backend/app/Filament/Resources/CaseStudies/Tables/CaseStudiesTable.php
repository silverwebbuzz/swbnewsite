<?php

namespace App\Filament\Resources\CaseStudies\Tables;

use App\Filament\Content\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class CaseStudiesTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [TextColumn::make('client')->searchable()], []);
    }
}
