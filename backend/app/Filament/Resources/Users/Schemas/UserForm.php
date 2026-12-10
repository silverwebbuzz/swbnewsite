<?php

namespace App\Filament\Resources\Users\Schemas;

use App\Enums\UserRole;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;
use Illuminate\Validation\Rules\Password;

class UserForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')->required()->maxLength(120),
                TextInput::make('email')->email()->required()->maxLength(254)->unique(ignoreRecord: true),
                TextInput::make('password')->password()->revealable()->rule(Password::default())
                    ->required(fn (string $operation): bool => $operation === 'create')
                    ->dehydrated(fn (?string $state): bool => filled($state))
                    ->helperText('At least 12 characters with upper and lower case, a number and a symbol. Leave empty to keep the current password.'),
                Select::make('roles')->relationship('roles', 'name')->multiple()->preload()->required()
                    ->getOptionLabelFromRecordUsing(fn ($record): string => UserRole::tryFrom($record->name)?->label() ?? $record->name),
                Toggle::make('is_active')->label('Can sign in')->default(true),
            ]);
    }
}
