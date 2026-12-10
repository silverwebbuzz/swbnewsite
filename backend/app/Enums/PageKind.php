<?php

namespace App\Enums;

/**
 * Groups pages in the admin (service pages, hire pages, legal pages...).
 */
enum PageKind: string
{
    case Page = 'page';
    case Service = 'service';
    case Hire = 'hire';
    case Uae = 'uae';
    case Legal = 'legal';

    public function label(): string
    {
        return match ($this) {
            self::Page => 'Page',
            self::Service => 'IT service',
            self::Hire => 'Hire developers',
            self::Uae => 'UAE service',
            self::Legal => 'Legal',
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
