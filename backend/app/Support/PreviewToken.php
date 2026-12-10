<?php

namespace App\Support;

/**
 * Short-lived token that lets the front end fetch a draft for preview.
 */
class PreviewToken
{
    public static function make(string $path, int $minutes = 60): string
    {
        $expires = now()->addMinutes($minutes)->timestamp;

        return $expires.'.'.self::sign(Paths::normalize($path), $expires);
    }

    public static function isValid(?string $token, string $path): bool
    {
        [$expires, $signature] = array_pad(explode('.', (string) $token, 2), 2, '');

        return ctype_digit($expires)
            && (int) $expires >= now()->timestamp
            && hash_equals(self::sign(Paths::normalize($path), (int) $expires), $signature);
    }

    private static function sign(string $path, int $expires): string
    {
        return hash_hmac('sha256', 'preview|'.$path.'|'.$expires, (string) config('app.key'));
    }
}
