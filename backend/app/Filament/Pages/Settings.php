<?php

namespace App\Filament\Pages;

use App\Enums\UserRole;
use App\Filament\Concerns\RestrictedToRoles;
use App\Models\Setting;
use BackedEnum;
use Filament\Forms\Components\DatePicker;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Site settings: contact details, footer disclaimer, prices-published date, lead notifications.
 * Values are stored one per key in the settings table and served to the front end by GET /api/v1/site.
 */
class Settings extends Page
{
    use RestrictedToRoles;

    /** @var list<UserRole> */
    protected static array $allowedRoles = [UserRole::Editor];

    protected string $view = 'filament.pages.settings';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedCog6Tooth;

    protected static string|UnitEnum|null $navigationGroup = 'Site';

    protected static ?int $navigationSort = 2;

    /** Keys edited on this page; everything else (logo, url) is kept as is. */
    private const KEYS = ['name', 'legalName', 'email', 'phones', 'whatsapp', 'address', 'social', 'disclaimer', 'primaryCta', 'pricesPublishedOn', 'leadNotifyEmail', 'robotsAiBlocked', 'robotsAiAllowed', 'robotsDisallow'];

    /** @var array<string, mixed> */
    public array $data = [];

    public function mount(): void
    {
        $this->form->fill(array_intersect_key(Setting::allValues(), array_flip(self::KEYS)));
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Section::make('Company')->schema([
                TextInput::make('name')->label('Brand name')->required()->maxLength(80),
                TextInput::make('legalName')->label('Legal name')->required()->maxLength(120),
                TextInput::make('address')->label('Location shown in the footer')->required()->maxLength(160),
            ])->columns(3),
            Section::make('Contact')->schema([
                TextInput::make('email')->label('Public email')->email()->required(),
                TextInput::make('whatsapp')->label('WhatsApp link')->url()->placeholder('https://wa.me/918200455497'),
                Repeater::make('phones')->schema([
                    TextInput::make('label')->required()->maxLength(30),
                    TextInput::make('value')->label('Number as shown')->required()->maxLength(40),
                    TextInput::make('href')->label('Dial link')->required()->startsWith(['tel:'])->maxLength(40),
                ])->columns(3)->maxItems(4)->columnSpanFull(),
                Repeater::make('social')->label('Social profiles')->schema([
                    TextInput::make('label')->required()->maxLength(30),
                    TextInput::make('href')->label('Link')->url()->required(),
                ])->columns(2)->maxItems(8)->columnSpanFull(),
            ])->columns(2),
            Section::make('Header button')->statePath('primaryCta')->schema([
                TextInput::make('label')->required()->maxLength(40),
                TextInput::make('href')->label('Link')->required()->maxLength(200),
            ])->columns(2),
            Section::make('Legal and prices')->schema([
                Textarea::make('disclaimer')->label('Footer disclaimer')->required()->rows(3)
                    ->helperText('Wording fixed by the brief for the UAE services. Change only with legal advice.'),
                DatePicker::make('pricesPublishedOn')->label('Prices as published on')->native(false)->required()
                    ->helperText('Shown with every price as "Prices as published on <date>". Update it whenever you recheck prices.'),
            ]),
            Section::make('Search engines and AI crawlers (robots.txt)')
                ->description('Regular search engines (Google, Bing, Apple) can always crawl the public site. robots.txt is a request that well-behaved bots follow; Cloudflare can enforce the AI training block at the edge.')
                ->schema([
                    TagsInput::make('robotsAiBlocked')->label('AI training crawlers to block')->placeholder('Add a user agent, e.g. GPTBot')
                        ->helperText('Owner decision 2026-12-09: block bots that collect training data.'),
                    TagsInput::make('robotsAiAllowed')->label('AI search and assistant bots to allow')->placeholder('Add a user agent, e.g. OAI-SearchBot')
                        ->helperText('Bots that fetch pages to answer a user or show search results.'),
                    TagsInput::make('robotsDisallow')->label('Paths no bot should crawl')->placeholder('/path/')
                        ->helperText('The admin, API, preview and search pages are always excluded.'),
                ]),
            Section::make('Leads')->schema([
                TextInput::make('leadNotifyEmail')->label('Default address for new-lead emails')->email()->required(),
            ]),
        ]);
    }

    public function save(): void
    {
        $data = $this->form->getState();

        DB::transaction(function () use ($data): void {
            foreach (self::KEYS as $key) {
                Setting::write($key, $data[$key] ?? null);
            }
        });

        Notification::make()->title('Settings saved. The site updates within a few seconds.')->success()->send();
    }
}
