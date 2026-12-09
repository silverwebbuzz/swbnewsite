<?php

namespace App\Enums;

/**
 * CMS roles (stored as spatie/laravel-permission role names).
 */
enum UserRole: string
{
    case SuperAdmin = 'super_admin';
    case Editor = 'editor';
    case Author = 'author';

    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Super admin',
            self::Editor => 'Editor',
            self::Author => 'Author',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
