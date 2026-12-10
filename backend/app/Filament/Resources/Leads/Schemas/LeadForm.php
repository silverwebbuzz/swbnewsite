<?php

namespace App\Filament\Resources\Leads\Schemas;

use App\Enums\LeadStatus;
use App\Models\Lead;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\KeyValueEntry;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Group;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;

class LeadForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema->columns(3)->components([
            Group::make([
                Section::make('Contact')->schema([
                    TextInput::make('name')->maxLength(200),
                    TextInput::make('email')->email()->maxLength(254),
                    TextInput::make('phone')->tel()->maxLength(60),
                    TextInput::make('service')->maxLength(200),
                    Textarea::make('message')->rows(6)->columnSpanFull(),
                ])->columns(2),
                Section::make('Where it came from')->schema([
                    TextEntry::make('form.name')->label('Form')->placeholder('Added by hand'),
                    TextEntry::make('created_at')->label('Received')->dateTime('j M Y, H:i'),
                    TextEntry::make('page_url')->label('Page')->placeholder('—')->url(fn (?Lead $record): ?string => $record?->page_url, shouldOpenInNewTab: true)->columnSpanFull(),
                    TextEntry::make('referrer')->placeholder('—')->columnSpanFull(),
                    KeyValueEntry::make('utm')->label('Campaign (UTM)')->placeholder('—')->columnSpanFull(),
                    KeyValueEntry::make('data')->label('Other answers')->placeholder('—')->columnSpanFull(),
                ])->columns(2)->collapsible()->visibleOn('edit'),
            ])->columnSpan(2),
            Section::make('Pipeline')->schema([
                Select::make('status')->options(LeadStatus::options())->default(LeadStatus::New->value)->required()->native(false),
                Select::make('assigned_to')->label('Owner')->relationship('assignee', 'name')->searchable()->preload(),
            ])->columnSpan(1),
        ]);
    }
}
