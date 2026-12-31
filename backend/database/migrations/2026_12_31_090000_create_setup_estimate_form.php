<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The form behind the UAE cost calculator. Its answers (activity, owners, route …) are filled in by
 * the calculator steps; the visitor types only the contact fields. Skipped if the key already exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('forms')->insertOrIgnore([
            'key' => 'setup-estimate',
            'name' => 'Setup calculator',
            'fields' => json_encode([
                ['name' => 'name', 'label' => 'Your name', 'type' => 'text', 'required' => true, 'autoComplete' => 'name'],
                ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'required' => true, 'autoComplete' => 'email'],
                ['name' => 'phone', 'label' => 'Phone or WhatsApp', 'type' => 'tel', 'required' => false, 'autoComplete' => 'tel'],
                ['name' => 'message', 'label' => 'Anything else we should know?', 'type' => 'textarea', 'required' => false],
                ['name' => 'service', 'label' => 'Service', 'type' => 'text', 'required' => false],
                ['name' => 'business_activity', 'label' => 'Business activity', 'type' => 'text', 'required' => false],
                ['name' => 'setup_reason', 'label' => 'Reason for setup', 'type' => 'text', 'required' => false],
                ['name' => 'owners', 'label' => 'Owners', 'type' => 'number', 'required' => false],
                ['name' => 'setup_route', 'label' => 'Setup route', 'type' => 'text', 'required' => false],
                ['name' => 'office_type', 'label' => 'Office type', 'type' => 'text', 'required' => false],
                ['name' => 'residence_visas', 'label' => 'Residence visas', 'type' => 'number', 'required' => false],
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
