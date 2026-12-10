<?php

namespace App\Filament\Resources\Menus\Pages;

use App\Filament\Resources\Menus\MenuResource;
use Filament\Resources\Pages\EditRecord;

class EditMenu extends EditRecord
{
    protected static string $resource = MenuResource::class;

    /**
     * The empty bottom strip of a plain link is not stored.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        $data['items'] = array_values(array_map(function (array $item): array {
            if (isset($item['footer']) && blank($item['footer']['text'] ?? null) && blank($item['footer']['cta']['label'] ?? null)) {
                unset($item['footer']);
            }
            if (array_key_exists('groups', $item) && $item['groups'] === []) {
                unset($item['groups']);
            }

            return $item;
        }, $data['items'] ?? []));

        return $data;
    }
}
