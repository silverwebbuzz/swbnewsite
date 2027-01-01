<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The quote form on /uae/ecommerce-launch-package/. Skipped if the key already exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('forms')->insertOrIgnore([
            'key' => 'ecommerce-launch',
            'name' => 'Ecommerce launch quote',
            'fields' => json_encode([
                ['name' => 'name', 'label' => 'Your name', 'type' => 'text', 'required' => true, 'autoComplete' => 'name', 'half' => true],
                ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'required' => true, 'autoComplete' => 'email', 'half' => true],
                ['name' => 'products', 'label' => 'What will you sell?', 'type' => 'text', 'required' => true],
                ['name' => 'service', 'label' => 'Where are you now?', 'type' => 'select', 'required' => true, 'options' => ['Ecommerce launch: starting from scratch', 'Ecommerce launch: have a UAE licence, need a store', 'Ecommerce launch: have a store, need a UAE licence']],
                ['name' => 'customers', 'label' => 'Where are your customers?', 'type' => 'select', 'required' => true, 'options' => ['Mainly in the UAE', 'Mainly outside the UAE', 'Both'], 'half' => true],
                ['name' => 'store_platform', 'label' => 'Store platform', 'type' => 'select', 'required' => true, 'options' => ['Not sure yet', 'Shopify', 'WooCommerce', 'Another platform'], 'half' => true],
                ['name' => 'phone', 'label' => 'Phone', 'type' => 'tel', 'required' => false, 'autoComplete' => 'tel'],
                ['name' => 'message', 'label' => 'Anything else we should know?', 'type' => 'textarea', 'required' => false],
            ]),
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Kept on rollback: leads may already point at the form.
     */
    public function down(): void {}
};
