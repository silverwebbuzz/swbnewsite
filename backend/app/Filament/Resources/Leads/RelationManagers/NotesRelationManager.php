<?php

namespace App\Filament\Resources\Leads\RelationManagers;

use Filament\Actions\CreateAction;
use Filament\Actions\DeleteAction;
use Filament\Forms\Components\Textarea;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

/**
 * Call notes and follow-ups on a lead, newest first.
 */
class NotesRelationManager extends RelationManager
{
    protected static string $relationship = 'notes';

    protected static ?string $title = 'Notes';

    public function form(Schema $schema): Schema
    {
        return $schema->components([Textarea::make('body')->label('Note')->required()->rows(4)->maxLength(5000)->columnSpanFull()]);
    }

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('body')->label('Note')->wrap(),
                TextColumn::make('user.name')->label('By')->placeholder('—'),
                TextColumn::make('created_at')->label('When')->since(),
            ])
            ->headerActions([
                CreateAction::make()->label('Add note')->mutateDataUsing(fn (array $data): array => [...$data, 'user_id' => auth()->id()]),
            ])
            ->recordActions([DeleteAction::make()]);
    }
}
