<?php

namespace App\Filament\Resources\NotFoundHits\Pages;

use App\Filament\Resources\NotFoundHits\NotFoundHitResource;
use Filament\Resources\Pages\ListRecords;

class ListNotFoundHits extends ListRecords
{
    protected static string $resource = NotFoundHitResource::class;
}
