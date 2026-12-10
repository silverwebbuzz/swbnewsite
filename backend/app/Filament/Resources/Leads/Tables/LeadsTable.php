<?php

namespace App\Filament\Resources\Leads\Tables;

use App\Enums\LeadStatus;
use App\Models\Lead;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class LeadsTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with(['form', 'assignee']))
            ->columns([
                TextColumn::make('created_at')->label('Received')->dateTime('j M, H:i')->sortable(),
                TextColumn::make('name')->searchable()->description(fn (Lead $record): ?string => $record->email)->placeholder('—'),
                TextColumn::make('phone')->searchable()->toggleable(isToggledHiddenByDefault: true),
                TextColumn::make('service')->badge()->color('gray')->placeholder('—'),
                TextColumn::make('status')->badge()->formatStateUsing(fn (LeadStatus $state): string => $state->label())->color(fn (LeadStatus $state): string => $state->color()),
                TextColumn::make('assignee.name')->label('Owner')->placeholder('Unassigned'),
                TextColumn::make('form.name')->label('Form')->toggleable(isToggledHiddenByDefault: true),
            ])
            ->defaultSort('created_at', 'desc')
            ->searchable()
            ->filters([
                SelectFilter::make('status')->options(LeadStatus::options())->multiple()
                    ->default(array_values(array_diff(array_keys(LeadStatus::options()), [LeadStatus::Spam->value]))),
                SelectFilter::make('service')->options(fn (): array => Lead::query()->whereNotNull('service')->distinct()->orderBy('service')->pluck('service', 'service')->all()),
                SelectFilter::make('assigned_to')->label('Owner')->relationship('assignee', 'name'),
            ])
            ->recordActions([EditAction::make()->label('Open')])
            ->toolbarActions([
                BulkActionGroup::make([
                    BulkAction::make('setStatus')->label('Change status')
                        ->schema([Select::make('status')->options(LeadStatus::options())->required()])
                        ->action(fn (Collection $records, array $data) => $records->each->update(['status' => $data['status']]))
                        ->deselectRecordsAfterCompletion(),
                    DeleteBulkAction::make(),
                ]),
            ]);
    }
}
