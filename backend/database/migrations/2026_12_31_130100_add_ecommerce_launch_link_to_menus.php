<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Adds "Ecommerce launch package" to the header menu (after Ecommerce licence) and the footer (after
 * Setup packages). Other menu edits are kept, and a link already there is not added twice.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('menus')->whereIn('location', ['header', 'footer'])->get() as $menu) {
            $items = json_decode($menu->items, true);

            if (! is_array($items)) {
                continue;
            }

            $after = $menu->location === 'header' ? '/uae/ecommerce-licence/' : '/uae/packages/';
            $updated = $this->insert($items, $after, ['label' => 'Ecommerce launch package', 'href' => '/uae/ecommerce-launch-package/']);

            if ($updated !== $items) {
                DB::table('menus')->where('id', $menu->id)->update(['items' => json_encode($updated), 'updated_at' => now()]);
            }
        }
    }

    /**
     * Kept on rollback: the menus may have been edited since.
     */
    public function down(): void {}

    /**
     * Adds the link after $after in every "links" list that holds it.
     *
     * @param  array<mixed>  $node
     * @param  array<string, string>  $link
     * @return array<mixed>
     */
    private function insert(array $node, string $after, array $link): array
    {
        foreach ($node as $key => $value) {
            if (! is_array($value)) {
                continue;
            }

            if ($key === 'links') {
                $hrefs = array_column($value, 'href');
                $position = array_search($after, $hrefs, true);

                if ($position !== false && ! in_array($link['href'], $hrefs, true)) {
                    array_splice($value, $position + 1, 0, [$link]);
                }
                $node[$key] = $value;
            } else {
                $node[$key] = $this->insert($value, $after, $link);
            }
        }

        return $node;
    }
};
