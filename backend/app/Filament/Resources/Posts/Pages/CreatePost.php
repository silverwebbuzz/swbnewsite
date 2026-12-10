<?php

namespace App\Filament\Resources\Posts\Pages;

use App\Filament\Content\HandlesBlocks;
use App\Filament\Resources\Posts\PostResource;
use Filament\Resources\Pages\CreateRecord;

class CreatePost extends CreateRecord
{
    use HandlesBlocks;

    protected static string $resource = PostResource::class;
}
