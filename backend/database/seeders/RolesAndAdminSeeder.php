<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Creates the CMS roles and a first Super admin. Safe to re-run.
 *
 * Credentials come from ADMIN_EMAIL / ADMIN_PASSWORD; if no password is set,
 * a random one is generated and printed once.
 */
class RolesAndAdminSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (UserRole::cases() as $role) {
            Role::findOrCreate($role->value, 'web');
        }

        $email = env('ADMIN_EMAIL', 'admin@silverwebbuzz.test');

        if (User::where('email', $email)->exists()) {
            $this->command?->info("Super admin {$email} already exists, left unchanged.");

            return;
        }

        $password = env('ADMIN_PASSWORD') ?: Str::password(20);

        $user = User::create([
            'name' => 'Super Admin',
            'email' => $email,
            'password' => $password,
            'is_active' => true,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();
        $user->assignRole(UserRole::SuperAdmin->value);

        $this->command?->warn("Super admin created: {$email}");
        if (! env('ADMIN_PASSWORD')) {
            $this->command?->warn("Generated password (shown once, change it after first login): {$password}");
        }
    }
}
