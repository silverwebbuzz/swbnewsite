<?php

namespace App\Filament\Resources\Users\Tables;

use App\Enums\UserRole;
use Filament\Actions\EditAction;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class UsersTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->searchable()->description(fn ($record): string => $record->email),
                TextColumn::make('roles.name')->badge()->formatStateUsing(fn (string $state): string => UserRole::tryFrom($state)?->label() ?? $state),
                IconColumn::make('is_active')->label('Active')->boolean(),
                TextColumn::make('last_login_at')->label('Last sign-in')->since()->placeholder('Never'),
            ])
            ->recordActions([EditAction::make()])
            ->toolbarActions([]);
    }
}
