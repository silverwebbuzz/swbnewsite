<?php

namespace App\Filament\Content;

use App\Filament\Blocks\BlockBuilder;

/**
 * Converts stored blocks to the builder's format on fill, and back on save.
 * Used by the Create and Edit pages of every routable resource.
 */
trait HandlesBlocks
{
    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        $data['blocks'] = BlockBuilder::toBuilderState($data['blocks'] ?? []);
        $data['seo'] = (array) ($data['seo'] ?? []);

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        return $this->prepareContentData($data);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeCreate(array $data): array
    {
        return [...$this->prepareContentData($data), 'author_id' => auth()->id()];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function prepareContentData(array $data): array
    {
        $data['blocks'] = BlockBuilder::fromBuilderState($data['blocks'] ?? []);
        $data['seo'] = array_filter((array) ($data['seo'] ?? []), fn (mixed $v): bool => $v !== null && $v !== '' && $v !== false);

        if (($data['status'] ?? null) === 'published' && blank($data['published_at'] ?? null)) {
            $data['published_at'] = now();
        }

        return $data;
    }
}
