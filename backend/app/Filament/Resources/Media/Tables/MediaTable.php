<?php

namespace App\Filament\Resources\Media\Tables;

use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Tables\Columns\ImageColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class MediaTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                ImageColumn::make('path')->label('')->disk('public')->square()->imageSize(56),
                TextColumn::make('alt')->searchable()->limit(60)->description(fn ($record): string => $record->url()),
                TextColumn::make('width')->label('Size')->formatStateUsing(fn ($record): string => $record->width ? "{$record->width} × {$record->height}" : '—'),
                TextColumn::make('size')->label('File size')->formatStateUsing(fn (int $state): string => number_format($state / 1024).' KB')->sortable(),
                TextColumn::make('created_at')->label('Uploaded')->since()->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->searchable(['alt', 'filename', 'legacy_url'])
            ->recordActions([EditAction::make()])
            ->toolbarActions([BulkActionGroup::make([DeleteBulkAction::make()])]);
    }
}
