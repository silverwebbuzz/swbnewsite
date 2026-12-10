<?php

namespace App\Filament\Resources\Menus\Schemas;

use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;

class MenuForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Hidden::make('location')->dehydrated(false),
                TextInput::make('name')->required()->maxLength(120),
                Repeater::make('items')->label('Menu items')->columnSpanFull()->reorderableWithButtons()->collapsible()->collapsed()
                    ->itemLabel(fn (array $state): ?string => $state['label'] ?? $state['title'] ?? null)
                    ->schema(fn (Get $get): array => match ($get('location')) {
                        'header' => self::headerItem(),
                        'footer' => [
                            TextInput::make('title')->label('Column heading')->required(),
                            self::links('links', withDescription: false),
                        ],
                        default => [TextInput::make('label')->required(), TextInput::make('href')->label('Link')->required()],
                    }),
            ]);
    }

    /**
     * @return list<mixed>
     */
    private static function headerItem(): array
    {
        return [
            TextInput::make('label')->required()->maxLength(40),
            TextInput::make('href')->label('Link')->required(),
            Repeater::make('groups')->label('Mega-menu columns (leave empty for a plain link)')->schema([
                TextInput::make('title')->label('Column heading')->required(),
                self::links('links', withDescription: true),
            ])->defaultItems(0)->maxItems(5)->itemLabel(fn (array $state): ?string => $state['title'] ?? null)->collapsible()->collapsed()->columnSpanFull(),
            Section::make('Bottom strip')->statePath('footer')->schema([
                Textarea::make('text')->rows(2),
                TextInput::make('cta.label')->label('Button text'),
                TextInput::make('cta.href')->label('Button link'),
            ])->columns(3)->collapsed()->columnSpanFull(),
        ];
    }

    private static function links(string $name, bool $withDescription): Repeater
    {
        return Repeater::make($name)->schema(array_filter([
            TextInput::make('label')->required(),
            TextInput::make('href')->label('Link')->required(),
            $withDescription ? TextInput::make('description')->maxLength(80) : null,
        ]))->columns($withDescription ? 3 : 2)->reorderableWithButtons()->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->collapsible()->collapsed()->columnSpanFull();
    }
}
