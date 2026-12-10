<?php

namespace App\Filament\Resources\Pages\Tables;

use App\Enums\PageKind;
use App\Filament\Content\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;

class PagesTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [TextColumn::make('kind')->label('Type')->badge()->color('gray')->formatStateUsing(fn (PageKind $state): string => $state->label())], [SelectFilter::make('kind')->label('Type')->options(PageKind::options())]);
    }
}
