<?php

namespace App\Filament\Resources\CaseStudies\Pages;

use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\CaseStudies\CaseStudyResource;
use Filament\Resources\Pages\CreateRecord;

class CreateCaseStudy extends CreateRecord
{
    use HandlesBlocks;

    protected static string $resource = CaseStudyResource::class;
}
