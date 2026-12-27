<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BoxItemController;
use App\Http\Controllers\Admin\CardStyleController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuLinkController;
use App\Http\Controllers\Admin\OccasionController;
use App\Http\Controllers\Admin\PackagingController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\BuilderController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\SiteController;
use App\Http\Middleware\PublicContentCache;
use Illuminate\Support\Facades\Route;

// Everything here is served under /api/v1 (see bootstrap/app.php).
Route::get('/health', HealthController::class);

Route::middleware(['throttle:public', PublicContentCache::class])->group(function () {
    Route::get('/site', [SiteController::class, 'site']);
    Route::get('/settings', [SiteController::class, 'settings']);
    Route::get('/products', [CatalogController::class, 'products']);
    Route::get('/occasions', [CatalogController::class, 'occasions']);
    Route::get('/builder', BuilderController::class);
    Route::get('/home', [HomeController::class, 'home']);
    Route::get('/pages/{key}', [HomeController::class, 'page']);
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

        Route::get('/occasions', [OccasionController::class, 'index']);
        Route::post('/occasions', [OccasionController::class, 'store']);
        Route::put('/occasions/reorder', [OccasionController::class, 'reorder']);
        Route::get('/occasions/{occasion}', [OccasionController::class, 'show'])->whereNumber('occasion');
        Route::put('/occasions/{occasion}', [OccasionController::class, 'update'])->whereNumber('occasion');
        Route::delete('/occasions/{occasion}', [OccasionController::class, 'destroy'])->whereNumber('occasion');
        Route::patch('/occasions/{occasion}/visibility', [OccasionController::class, 'visibility'])->whereNumber('occasion');

        Route::get('/products', [ProductController::class, 'index']);
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/reorder', [ProductController::class, 'reorder']);
        Route::put('/products/featured', [ProductController::class, 'featured']);
        Route::get('/products/{product}', [ProductController::class, 'show'])->whereNumber('product');
        Route::put('/products/{product}', [ProductController::class, 'update'])->whereNumber('product');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->whereNumber('product');
        Route::patch('/products/{product}/visibility', [ProductController::class, 'visibility'])->whereNumber('product');
        Route::patch('/products/{product}/availability', [ProductController::class, 'availability'])->whereNumber('product');
        Route::put('/products/{product}/media/reorder', [ProductController::class, 'reorderMedia'])->whereNumber('product');
        Route::post('/products/{product}/media/gallery', [ProductController::class, 'upload'])->whereNumber('product');

        foreach ([
            'packagings' => [PackagingController::class, 'image'],
            'box-items' => [BoxItemController::class, 'image'],
            'card-styles' => [CardStyleController::class, 'paper|preview'],
        ] as $path => [$controller, $collections]) {
            Route::get("/{$path}", [$controller, 'index']);
            Route::post("/{$path}", [$controller, 'store']);
            Route::put("/{$path}/reorder", [$controller, 'reorder']);
            Route::get("/{$path}/{id}", [$controller, 'show'])->whereNumber('id');
            Route::put("/{$path}/{id}", [$controller, 'update'])->whereNumber('id');
            Route::delete("/{$path}/{id}", [$controller, 'destroy'])->whereNumber('id');
            Route::patch("/{$path}/{id}/visibility", [$controller, 'visibility'])->whereNumber('id');
            Route::post("/{$path}/{id}/media/{collection}", [$controller, 'upload'])->whereNumber('id')->where('collection', $collections);
        }
    });
});
