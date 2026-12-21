<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

// Everything here is served under /api/v1 (see bootstrap/app.php).
Route::get('/health', HealthController::class);

Route::prefix('admin')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:admin-login');

    Route::middleware(['auth:sanctum', 'ability:admin,staff'])->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::put('/auth/password', [AuthController::class, 'password'])->middleware('throttle:admin-password');
    });
});
