<?php

namespace App\Filament\Resources\NotFoundHits;

use App\Enums\UserRole;
use App\Filament\Concerns\RestrictedToRoles;
use App\Filament\Resources\NotFoundHits\Pages\ListNotFoundHits;
use App\Models\NotFoundHit;
use BackedEnum;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\DeleteBulkAction;
use Filament\Resources\Resource;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use UnitEnum;

/**
 * Read-only list of URLs that answered 404, most frequent first. Fix the link that points to
 * them, or create the page; delete a row once it is dealt with.
 */
class NotFoundHitResource extends Resource
{
    use RestrictedToRoles;

    /** @var list<UserRole> */
    protected static array $allowedRoles = [UserRole::Editor];

    protected static ?string $model = NotFoundHit::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedExclamationTriangle;

    protected static string|UnitEnum|null $navigationGroup = 'Site';

    protected static ?int $navigationSort = 20;

    protected static ?string $modelLabel = '404 entry';

    protected static ?string $pluralModelLabel = '404 log';

    public static function canCreate(): bool
    {
        return false;
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('path')->searchable()->copyable()->wrap()->url(fn (NotFoundHit $record): string => $record->path, shouldOpenInNewTab: true),
                TextColumn::make('hits')->numeric()->sortable(),
                TextColumn::make('last_referrer')->label('Last linked from')->placeholder('Direct or unknown')->limit(60)->toggleable(),
                TextColumn::make('last_seen_at')->label('Last seen')->since()->sortable(),
                TextColumn::make('first_seen_at')->label('First seen')->date()->sortable()->toggleable(isToggledHiddenByDefault: true),
            ])
            ->defaultSort('hits', 'desc')
            ->recordActions([DeleteAction::make()->label('Dealt with')])
            ->toolbarActions([BulkActionGroup::make([DeleteBulkAction::make()])])
            ->emptyStateHeading('No 404s recorded')
            ->emptyStateDescription('URLs that answer "page not found" on the public site appear here.');
    }

    public static function getPages(): array
    {
        return ['index' => ListNotFoundHits::route('/')];
    }
}
