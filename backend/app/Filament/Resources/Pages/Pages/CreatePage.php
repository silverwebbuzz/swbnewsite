<?php

namespace App\Filament\Resources\Pages\Pages;

use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Pages\PageResource;
use Filament\Resources\Pages\CreateRecord;

class CreatePage extends CreateRecord
{
    use HandlesBlocks;

    protected static string $resource = PageResource::class;
}
