<?php

namespace App\Filament\Resources\Forms\Schemas;

use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;

class FormForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')->required()->maxLength(120),
                TextInput::make('key')->required()->alphaDash()->maxLength(60)->unique(ignoreRecord: true)
                    ->helperText('Used in page Contact form sections and in the submit URL. Avoid changing it once live.'),
                TextInput::make('notify_email')->label('Send new leads to')->email()->placeholder(config('cms.lead_notify_email')),
                TextInput::make('success_message')->label('Thank-you message')->maxLength(250),
                Toggle::make('is_active')->label('Accepting submissions')->default(true),
                Repeater::make('fields')->schema([
                    TextInput::make('label')->required()->maxLength(120),
                    TextInput::make('name')->label('Field key')->required()->alphaDash()->maxLength(40)->notIn(['company_website', 'altcha', 'page_url', 'referrer', 'utm']),
                    Select::make('type')->options(['text' => 'Text', 'email' => 'Email', 'tel' => 'Phone', 'number' => 'Number', 'select' => 'Dropdown', 'textarea' => 'Long text'])->required()->live(),
                    TextInput::make('autoComplete')->label('Autocomplete hint')->placeholder('name, email, tel…'),
                    Toggle::make('required')->inline(false),
                    Toggle::make('half')->label('Half width')->inline(false),
                    TagsInput::make('options')->visible(fn (Get $get): bool => $get('type') === 'select')->columnSpanFull(),
                ])->columns(6)->itemLabel(fn (array $state): ?string => $state['label'] ?? null)->reorderableWithButtons()->collapsible()->columnSpanFull()
                    ->helperText('Fields named name, email, phone, service and message fill the matching lead columns; others are kept as extra details.'),
            ]);
    }
}
