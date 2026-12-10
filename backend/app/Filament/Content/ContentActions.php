<?php

namespace App\Filament\Content;

use App\Support\PreviewToken;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Support\Icons\Heroicon;
use Illuminate\Database\Eloquent\Model;

/**
 * Header actions for editing routable content: preview the draft, open the live page, delete.
 */
class ContentActions
{
    /**
     * @return list<Action>
     */
    public static function forEditPage(): array
    {
        return [
            Action::make('preview')->label('Preview')->icon(Heroicon::OutlinedEye)->color('gray')
                ->url(fn (Model $record): string => rtrim((string) config('cms.frontend_url'), '/').'/preview/?'.http_build_query([
                    'path' => $record->path, 'token' => PreviewToken::make($record->path),
                ]), shouldOpenInNewTab: true),
            Action::make('view')->label('View live')->icon(Heroicon::OutlinedArrowTopRightOnSquare)->color('gray')
                ->visible(fn (Model $record): bool => method_exists($record, 'isLive') && $record->isLive())
                ->url(fn (Model $record): string => rtrim((string) config('cms.frontend_url'), '/').$record->path, shouldOpenInNewTab: true),
            DeleteAction::make(),
        ];
    }
}
