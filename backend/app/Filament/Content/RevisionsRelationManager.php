<?php

namespace App\Filament\Content;

use App\Models\Revision;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

/**
 * History of earlier versions, each restorable in one click (the current version is saved as a revision first).
 */
class RevisionsRelationManager extends RelationManager
{
    protected static string $relationship = 'revisions';

    protected static ?string $title = 'History';

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('created_at')->label('Saved before')->dateTime('j M Y, H:i')->sortable(),
                TextColumn::make('user.name')->label('Changed by')->placeholder('System'),
                TextColumn::make('data.title')->label('Title then')->limit(60),
                TextColumn::make('data.status')->label('Status then')->badge(),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([
                Action::make('restore')->label('Restore')->icon(Heroicon::OutlinedArrowUturnLeft)->requiresConfirmation()
                    ->modalDescription('The page goes back to this version. The current version stays in the history.')
                    ->action(function (Revision $record): void {
                        $data = $record->data;
                        $owner = $this->getOwnerRecord();
                        $owner->fill([
                            'title' => $data['title'] ?? $owner->title,
                            'path' => $data['path'] ?? $owner->path,
                            'excerpt' => $data['excerpt'] ?? null,
                            'status' => $data['status'] ?? $owner->status,
                            'blocks' => is_string($data['blocks'] ?? null) ? json_decode($data['blocks'], true) : ($data['blocks'] ?? []),
                            'seo' => is_string($data['seo'] ?? null) ? json_decode($data['seo'], true) : ($data['seo'] ?? []),
                        ])->save();
                        Notification::make()->title('Version restored')->success()->send();
                        $this->redirect(request()->header('Referer') ?? url()->previous());
                    }),
            ]);
    }
}
