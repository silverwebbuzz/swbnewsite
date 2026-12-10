<?php

use App\Http\Controllers\Api\V1\AltchaController;
use App\Http\Controllers\Api\V1\ContentController;
use App\Http\Controllers\Api\V1\FormSubmissionController;
use App\Http\Controllers\Api\V1\NotFoundController;
use App\Http\Controllers\Api\V1\SiteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    // Read API for the Next.js server.
    Route::middleware('throttle:content')->group(function (): void {
        Route::get('site', SiteController::class)->name('site');
        Route::get('content', [ContentController::class, 'show'])->name('content.show');
        Route::get('paths', [ContentController::class, 'paths'])->name('paths');
        Route::get('sitemap', [ContentController::class, 'sitemap'])->name('sitemap');
        Route::get('search', [ContentController::class, 'search'])->name('search');
    });

    // 404 log, reported by the Next.js server only (shared secret; blocked in nginx for the public).
    Route::post('not-found', NotFoundController::class)->middleware('throttle:content')->name('not-found');

    // Public form endpoints, called from visitors' browsers.
    Route::get('altcha', AltchaController::class)->middleware('throttle:altcha')->name('altcha');
    Route::post('forms/{form:key}', FormSubmissionController::class)->middleware('throttle:forms')->name('forms.submit');
});
