<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Creates an admin account on a live server. Unlike the seeder it takes the email as an argument,
 * so it works with cached config. Two-factor setup is enforced by the panel at first sign-in.
 */
#[Signature('cms:create-admin
    {email : Email address the person signs in with}
    {--name= : Display name (defaults to the part before @)}
    {--role=super_admin : super_admin, editor or author}')]
#[Description('Create an admin account and print a one-time password')]
class CreateAdmin extends Command
{
    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));
        $role = UserRole::tryFrom((string) $this->option('role'));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->components->error("Not a valid email address: {$email}");

            return self::FAILURE;
        }
        if (! $role) {
            $this->components->error('Role must be one of: '.implode(', ', UserRole::values()));

            return self::FAILURE;
        }
        if (User::query()->where('email', $email)->exists()) {
            $this->components->error("An account for {$email} already exists. Manage it under Admin → Users.");

            return self::FAILURE;
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
        foreach (UserRole::cases() as $case) {
            Role::findOrCreate($case->value, 'web');
        }

        $password = Str::password(20);
        $user = User::query()->create([
            'name' => $this->option('name') ?: Str::before($email, '@'),
            'email' => $email,
            'password' => $password,
            'is_active' => true,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();
        $user->assignRole($role->value);

        $this->components->info("{$role->label()} account created for {$email}.");
        $this->line("One-time password (shown once; change it after first sign-in): {$password}");
        $this->line('Two-factor authentication is set up at first sign-in.');

        return self::SUCCESS;
    }
}
