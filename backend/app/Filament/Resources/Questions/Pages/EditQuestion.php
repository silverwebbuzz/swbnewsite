<?php

namespace App\Filament\Resources\Questions\Pages;

use App\Filament\Content\ContentActions;
use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Questions\QuestionResource;
use Filament\Resources\Pages\EditRecord;

class EditQuestion extends EditRecord
{
    use HandlesBlocks;

    protected static string $resource = QuestionResource::class;

    protected function getHeaderActions(): array
    {
        return ContentActions::forEditPage();
    }
}
