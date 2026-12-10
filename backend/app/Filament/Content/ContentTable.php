<?php

namespace App\Filament\Content;

use App\Enums\ContentStatus;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;

/**
 * List view shared by every routable type.
 */
class ContentTable
{
    /**
     * @param  list<mixed>  $extraColumns
     * @param  list<mixed>  $extraFilters
     */
    public static function configure(Table $table, array $extraColumns = [], array $extraFilters = []): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->searchable()->sortable()->limit(60)->description(fn ($record): string => $record->path),
                ...$extraColumns,
                TextColumn::make('status')->badge()->formatStateUsing(fn (ContentStatus $state): string => $state->label())
                    ->color(fn (ContentStatus $state): string => match ($state) {
                        ContentStatus::Published => 'success', ContentStatus::Draft => 'warning', ContentStatus::Archived => 'gray',
                    }),
                TextColumn::make('published_at')->label('Published')->dateTime('j M Y')->sortable(),
                TextColumn::make('updated_at')->label('Updated')->since()->sortable(),
            ])
            ->defaultSort('updated_at', 'desc')
            ->searchable()
            ->filters([SelectFilter::make('status')->options(ContentStatus::options()), ...$extraFilters])
            ->recordActions([EditAction::make()])
            ->toolbarActions([BulkActionGroup::make([DeleteBulkAction::make()])]);
    }
}
