<?php

use App\Models\Menu;
use Illuminate\Database\Migrations\Migration;

/**
 * Names the /blogs/ links "Blog" and adds one to the Company menu. Labels and links that were
 * changed in the admin stay as they are.
 */
return new class extends Migration
{
    private const OLD_LABELS = ['Insights and articles', 'Insights'];

    public function up(): void
    {
        foreach (Menu::query()->whereIn('location', ['header', 'footer'])->get() as $menu) {
            $items = $this->rename($menu->items ?? []);

            if ($menu->location === 'header') {
                $items = array_map(fn (array $item): array => $this->addToCompany($item), $items);
            }

            if ($items !== $menu->items) {
                $menu->update(['items' => $items]);
            }
        }
    }

    public function down(): void
    {
        // Menus are content: later edits in the admin must not be undone.
    }

    /**
     * @param  array<mixed>  $items
     * @return array<mixed>
     */
    private function rename(array $items): array
    {
        if (($items['href'] ?? null) === '/blogs/' && in_array($items['label'] ?? null, self::OLD_LABELS, true)) {
            $items['label'] = 'Blog';
        }

        return array_map(fn (mixed $value): mixed => is_array($value) ? $this->rename($value) : $value, $items);
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>
     */
    private function addToCompany(array $item): array
    {
        if (($item['label'] ?? null) !== 'Company') {
            return $item;
        }

        foreach ($item['groups'] ?? [] as $g => $group) {
            $hrefs = array_column($group['links'] ?? [], 'href');

            if (in_array('/blogs/', $hrefs, true)) {
                return $item;
            }

            $position = array_search('/case-study/', $hrefs, true);

            if ($position !== false) {
                array_splice($item['groups'][$g]['links'], $position + 1, 0, [['label' => 'Blog', 'href' => '/blogs/']]);

                return $item;
            }
        }

        return $item;
    }
};
