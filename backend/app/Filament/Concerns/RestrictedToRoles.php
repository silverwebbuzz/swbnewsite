<?php

namespace App\Filament\Concerns;

use App\Enums\UserRole;
use App\Models\User;

/**
 * Limits a resource or page to the listed CMS roles (super admins always pass).
 * Set `protected static array $allowedRoles` on the class using it.
 */
trait RestrictedToRoles
{
    public static function canAccess(): bool
    {
        $user = auth()->user();

        if (! $user instanceof User) {
            return false;
        }

        return $user->hasRole(UserRole::SuperAdmin->value)
            || $user->hasAnyRole(array_map(fn (UserRole $role): string => $role->value, static::$allowedRoles));
    }
}
