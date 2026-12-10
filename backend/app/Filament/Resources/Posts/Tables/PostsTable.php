<?php

namespace App\Filament\Resources\Posts\Tables;

use App\Filament\Content\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class PostsTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [TextColumn::make('categories.name')->label('Category')->badge()->color('gray')], []);
    }
}
