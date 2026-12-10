<?php

namespace App\Filament\Resources\Menus\Tables;

use Filament\Actions\EditAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class MenusTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name'),
                TextColumn::make('location')->badge()->color('gray'),
                TextColumn::make('updated_at')->label('Updated')->since(),
            ])
            ->paginated(false)
            ->recordActions([EditAction::make()])
            ->toolbarActions([]);
    }
}
