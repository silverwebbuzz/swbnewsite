<?php

namespace App\Filament\Resources\Pages\Pages;

use App\Filament\Content\ContentActions;
use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Pages\PageResource;
use Filament\Resources\Pages\EditRecord;

class EditPage extends EditRecord
{
    use HandlesBlocks;

    protected static string $resource = PageResource::class;

    protected function getHeaderActions(): array
    {
        return ContentActions::forEditPage();
    }
}
