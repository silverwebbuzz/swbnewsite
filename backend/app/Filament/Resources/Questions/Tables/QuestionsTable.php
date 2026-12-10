<?php

namespace App\Filament\Resources\Questions\Tables;

use App\Filament\Content\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class QuestionsTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [TextColumn::make('topic')->badge()->color('gray')], []);
    }
}
