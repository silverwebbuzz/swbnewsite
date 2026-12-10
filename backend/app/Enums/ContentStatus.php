<?php

namespace App\Enums;

/**
 * Publishing state of routable content. A published record with a future
 * published_at is "scheduled" and stays hidden until that time.
 */
enum ContentStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::Published => 'Published',
            self::Archived => 'Archived',
        };
    }

    /**
     * @return array<string, string>
     */
    public static function options(): array
    {
        return array_combine(array_column(self::cases(), 'value'), array_map(fn (self $case): string => $case->label(), self::cases()));
    }
}
