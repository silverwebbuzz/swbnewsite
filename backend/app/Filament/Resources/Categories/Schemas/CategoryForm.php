<?php

namespace App\Filament\Resources\Categories\Schemas;

use App\Support\Paths;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Unique;

class CategoryForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Select::make('scope')->label('Used for')->required()->default('post')->live()
                    ->options(['post' => 'Blog posts', 'case_study' => 'Case studies']),
                TextInput::make('name')->required()->maxLength(120)->live(onBlur: true)
                    ->afterStateUpdated(function (Set $set, ?string $state, string $operation): void {
                        if ($operation === 'create') {
                            $set('slug', Str::slug((string) $state));
                            $set('path', '/'.Str::slug((string) $state).'/');
                        }
                    }),
                TextInput::make('slug')->required()->alphaDash()->maxLength(120)->unique(ignoreRecord: true, modifyRuleUsing: fn (Unique $rule, Get $get): Unique => $rule->where('scope', $get('scope'))),
                TextInput::make('path')->required()->maxLength(300)
                    ->rule(fn (?Model $record): \Closure => function (string $attribute, mixed $value, \Closure $fail) use ($record): void {
                        if (Paths::isTaken((string) $value, $record)) {
                            $fail('Another page already uses this URL.');
                        }
                    }),
                Textarea::make('description')->rows(3)->columnSpanFull(),
                TextInput::make('seo.title')->label('SEO title')->maxLength(70),
                Textarea::make('seo.description')->label('Meta description')->rows(2)->maxLength(200),
            ]);
    }
}
