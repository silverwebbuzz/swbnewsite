<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The form behind the golden visa eligibility check. The check fills in the route, result and
 * answers; the visitor types only the contact fields. Skipped if the key already exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('forms')->insertOrIgnore([
            'key' => 'golden-visa-check',
            'name' => 'Golden visa check',
            'fields' => json_encode([
                ['name' => 'name', 'label' => 'Your name', 'type' => 'text', 'required' => true, 'autoComplete' => 'name'],
                ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'required' => true, 'autoComplete' => 'email'],
                ['name' => 'phone', 'label' => 'Phone or WhatsApp', 'type' => 'tel', 'required' => false, 'autoComplete' => 'tel'],
                ['name' => 'message', 'label' => 'Anything else we should know?', 'type' => 'textarea', 'required' => false],
                ['name' => 'service', 'label' => 'Service', 'type' => 'text', 'required' => false],
                ['name' => 'visa_route', 'label' => 'Visa route', 'type' => 'text', 'required' => false],
                ['name' => 'check_result', 'label' => 'Check result', 'type' => 'text', 'required' => false],
                ['name' => 'check_answers', 'label' => 'Check answers', 'type' => 'textarea', 'required' => false],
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
