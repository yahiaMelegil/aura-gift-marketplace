<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuLinkController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\SiteController;
use App\Http\Middleware\PublicContentCache;
use Illuminate\Support\Facades\Route;

// Everything here is served under /api/v1 (see bootstrap/app.php).
Route::get('/health', HealthController::class);

Route::middleware(['throttle:public', PublicContentCache::class])->group(function () {
    Route::get('/site', [SiteController::class, 'site']);
    Route::get('/settings', [SiteController::class, 'settings']);
});

Route::prefix('admin')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:admin-login');

    Route::middleware(['auth:sanctum', 'ability:admin,staff'])->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::put('/auth/password', [AuthController::class, 'password'])->middleware('throttle:admin-password');

        Route::get('/settings', [SettingsController::class, 'show']);
        Route::put('/settings', [SettingsController::class, 'update']);
        Route::post('/settings/media/{collection}', [SettingsController::class, 'upload']);
        Route::delete('/media/{id}', [MediaController::class, 'destroy'])->whereNumber('id');

        Route::get('/menu-links', [MenuLinkController::class, 'index']);
        Route::post('/menu-links', [MenuLinkController::class, 'store']);
        Route::put('/menu-links/reorder', [MenuLinkController::class, 'reorder']);
        Route::get('/menu-links/{menuLink}', [MenuLinkController::class, 'show']);
        Route::put('/menu-links/{menuLink}', [MenuLinkController::class, 'update']);
        Route::delete('/menu-links/{menuLink}', [MenuLinkController::class, 'destroy']);
        Route::patch('/menu-links/{menuLink}/visibility', [MenuLinkController::class, 'visibility']);
    });
});
