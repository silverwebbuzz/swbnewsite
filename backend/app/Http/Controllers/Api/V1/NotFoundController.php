<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\NotFoundHit;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * POST /api/v1/not-found: the Next.js server reports a URL it answered with 404.
 * Only the front end may call it (shared secret); nginx does not expose it to browsers.
 */
class NotFoundController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $secret = (string) config('cms.frontend_revalidate_secret');
        abort_unless($secret !== '' && hash_equals($secret, (string) $request->header('X-Revalidate-Secret')), 403);

        $data = $request->validate([
            'path' => ['required', 'string', 'max:500', 'starts_with:/'],
            'referrer' => ['nullable', 'string', 'max:500'],
        ]);

        NotFoundHit::record($data['path'], $data['referrer'] ?? null);

        return response()->noContent();
    }
}
