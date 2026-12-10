<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * One row per URL that answered 404 on the public site, with a hit counter, so editors can
 * spot broken links and old URLs worth recreating.
 */
#[Fillable(['path', 'path_hash', 'hits', 'last_referrer', 'first_seen_at', 'last_seen_at'])]
class NotFoundHit extends Model
{
    public $timestamps = false;

    /** Rows kept at most; the least recently seen are pruned first. */
    public const MAX_ROWS = 5000;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['first_seen_at' => 'datetime', 'last_seen_at' => 'datetime', 'hits' => 'integer'];
    }

    /** Count one 404 for this path (an atomic upsert, safe under concurrent requests). */
    public static function record(string $path, ?string $referrer): void
    {
        $now = now();

        static::query()->upsert(
            [['path' => $path, 'path_hash' => hash('sha256', $path), 'hits' => 1, 'last_referrer' => $referrer, 'first_seen_at' => $now, 'last_seen_at' => $now]],
            ['path_hash'],
            ['hits' => DB::raw('hits + 1'), 'last_referrer' => $referrer, 'last_seen_at' => $now],
        );
    }
}
