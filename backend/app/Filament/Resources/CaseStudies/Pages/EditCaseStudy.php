<?php

namespace App\Filament\Resources\CaseStudies\Pages;

use App\Filament\Content\ContentActions;
use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\CaseStudies\CaseStudyResource;
use Filament\Resources\Pages\EditRecord;

class EditCaseStudy extends EditRecord
{
    use HandlesBlocks;

    protected static string $resource = CaseStudyResource::class;

    protected function getHeaderActions(): array
    {
        return ContentActions::forEditPage();
    }
}
