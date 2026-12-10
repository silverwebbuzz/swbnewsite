<?php

namespace App\Filament\Resources\Posts\Pages;

use App\Filament\Content\ContentActions;
use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Posts\PostResource;
use Filament\Resources\Pages\EditRecord;

class EditPost extends EditRecord
{
    use HandlesBlocks;

    protected static string $resource = PostResource::class;

    protected function getHeaderActions(): array
    {
        return ContentActions::forEditPage();
    }
}
