<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The form on /uae/request-a-call/. Skipped if the key already exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('forms')->insertOrIgnore([
            'key' => 'call-request',
            'name' => 'Call request',
            'fields' => json_encode([
                ['name' => 'name', 'label' => 'Your name', 'type' => 'text', 'required' => true, 'autoComplete' => 'name', 'half' => true],
                ['name' => 'phone', 'label' => 'Phone with country code', 'type' => 'tel', 'required' => true, 'autoComplete' => 'tel', 'half' => true],
                ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'required' => true, 'autoComplete' => 'email', 'half' => true],
                ['name' => 'location', 'label' => 'Your country or city', 'type' => 'text', 'required' => true, 'autoComplete' => 'country-name', 'half' => true],
                ['name' => 'service', 'label' => 'What is the call about?', 'type' => 'select', 'required' => true, 'options' => ['UAE company setup', 'Visas and PRO services', 'Tax, accounting and compliance', 'Website, app or software', 'Something else']],
                ['name' => 'call_day', 'label' => 'Best day', 'type' => 'select', 'required' => true, 'options' => ['As soon as possible', 'Later this week', 'Next week'], 'half' => true],
                ['name' => 'call_time', 'label' => 'Best time, where you are', 'type' => 'select', 'required' => true, 'options' => ['Any time', 'Morning', 'Afternoon', 'Evening'], 'half' => true],
                ['name' => 'call_method', 'label' => 'How should we call?', 'type' => 'select', 'required' => true, 'options' => ['Phone call', 'WhatsApp call']],
                ['name' => 'message', 'label' => 'Anything we should prepare?', 'type' => 'textarea', 'required' => false],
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
