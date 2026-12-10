<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Menu;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;

/**
 * Site-wide settings and menus for the header and footer.
 */
class SiteController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'data' => [
                'settings' => (object) Setting::allValues(),
                'menus' => (object) Menu::query()->pluck('items', 'location')->all(),
            ],
        ]);
    }
}
