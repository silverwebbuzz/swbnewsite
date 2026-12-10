<?php

namespace App\Filament\Resources\Questions\Pages;

use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Questions\QuestionResource;
use Filament\Resources\Pages\CreateRecord;

class CreateQuestion extends CreateRecord
{
    use HandlesBlocks;

    protected static string $resource = QuestionResource::class;
}
