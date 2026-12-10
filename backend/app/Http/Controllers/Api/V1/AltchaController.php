<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\Altcha;
use Illuminate\Http\JsonResponse;

/**
 * Issues a proof-of-work challenge for the public forms.
 */
class AltchaController extends Controller
{
    public function __invoke(Altcha $altcha): JsonResponse
    {
        return response()->json($altcha->createChallenge())->header('Cache-Control', 'no-store');
    }
}
