<?php

namespace App\Filament\Resources\Authors\Tables;

use Filament\Actions\EditAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class AuthorsTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->searchable()->sortable()->description(fn ($record): ?string => $record->job_title),
                TextColumn::make('posts_count')->counts('posts')->label('Posts')->sortable(),
                TextColumn::make('questions_count')->counts('questions')->label('Q&A')->sortable(),
            ])
            ->defaultSort('name')
            ->recordActions([EditAction::make()]);
    }
}
