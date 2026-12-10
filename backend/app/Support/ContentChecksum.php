<?php

namespace App\Support;

/**
 * Checksum of generated content, stored with the record so a later refresh can tell
 * whether anyone has edited it in the admin since.
 */
class ContentChecksum
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public static function make(array $attributes): string
    {
        return md5((string) json_encode(self::canonical($attributes)));
    }

    /**
     * Enums as values and object keys sorted at every level: MySQL JSON columns re-order keys,
     * so the checksum must not depend on key order.
     */
    public static function canonical(mixed $value): mixed
    {
        if ($value instanceof \BackedEnum) {
            return $value->value;
        }

        if (! is_array($value)) {
            return $value;
        }

        $value = array_map(fn (mixed $item): mixed => self::canonical($item), $value);

        if (! array_is_list($value)) {
            ksort($value);
        }

        return $value;
    }
}
