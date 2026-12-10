<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// IndexNow key file (config cms.indexnow). nginx sends this one path to Laravel.
Route::get('/indexnow.txt', fn () => filled($key = config('cms.indexnow.key'))
    ? response((string) $key, 200, ['Content-Type' => 'text/plain; charset=utf-8'])
    : abort(404))->name('indexnow.key');
