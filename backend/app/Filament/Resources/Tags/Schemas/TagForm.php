<?php

namespace App\Filament\Resources\Tags\Schemas;

use App\Support\Paths;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TagForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')->required()->maxLength(120)->live(onBlur: true)
                    ->afterStateUpdated(function (Set $set, ?string $state, string $operation): void {
                        if ($operation === 'create') {
                            $set('slug', Str::slug((string) $state));
                            $set('path', '/tag/'.Str::slug((string) $state).'/');
                        }
                    }),
                TextInput::make('slug')->required()->alphaDash()->maxLength(120)->unique(ignoreRecord: true),
                TextInput::make('path')->required()->maxLength(300)
                    ->rule(fn (?Model $record): \Closure => function (string $attribute, mixed $value, \Closure $fail) use ($record): void {
                        if (Paths::isTaken((string) $value, $record)) {
                            $fail('Another page already uses this URL.');
                        }
                    }),

            ]);
    }
}
