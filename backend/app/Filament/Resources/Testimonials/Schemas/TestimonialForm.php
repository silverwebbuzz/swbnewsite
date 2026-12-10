<?php

namespace App\Filament\Resources\Testimonials\Schemas;

use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class TestimonialForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Textarea::make('quote')->required()->rows(4)->maxLength(2000)->columnSpanFull(),
                TextInput::make('name')->required()->maxLength(120),
                TextInput::make('role')->maxLength(120),
                TextInput::make('company')->maxLength(120),
                Select::make('rating')->options([5 => '5 stars', 4 => '4 stars', 3 => '3 stars']),
                TextInput::make('source')->placeholder('Clutch, Google, email…')->maxLength(60),
                Select::make('photo_media_id')->label('Photo')->relationship('photo', 'alt')->searchable(),
                Toggle::make('is_active')->label('Show on the site')->default(true),
            ]);
    }
}
