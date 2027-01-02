<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BoxItemController;
use App\Http\Controllers\Admin\CardNoteController;
use App\Http\Controllers\Admin\CardStyleController;
use App\Http\Controllers\Admin\DeliveryAreaController as AdminDeliveryAreaController;
use App\Http\Controllers\Admin\HeroSceneController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuLinkController;
use App\Http\Controllers\Admin\OccasionController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\PackagingController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\SectionController;
use App\Http\Controllers\Admin\SectionItemController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\BuilderController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\DeliveryAreaController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\QuoteController;
use App\Http\Controllers\SiteController;
use App\Http\Middleware\PublicContentCache;
use App\Http\Middleware\PublicWrite;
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
    Route::get('/delivery-areas', DeliveryAreaController::class);
});

Route::post('/quotes', QuoteController::class)->middleware(['throttle:quotes', PublicWrite::class]);
Route::post('/orders', OrderController::class)->middleware(['throttle:orders', PublicWrite::class]);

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

        Route::get('/delivery-areas', [AdminDeliveryAreaController::class, 'index']);
        Route::post('/delivery-areas', [AdminDeliveryAreaController::class, 'store']);
        Route::put('/delivery-areas/reorder', [AdminDeliveryAreaController::class, 'reorder']);
        Route::get('/delivery-areas/{id}', [AdminDeliveryAreaController::class, 'show'])->whereNumber('id');
        Route::put('/delivery-areas/{id}', [AdminDeliveryAreaController::class, 'update'])->whereNumber('id');
        Route::delete('/delivery-areas/{id}', [AdminDeliveryAreaController::class, 'destroy'])->whereNumber('id');
        Route::patch('/delivery-areas/{id}/visibility', [AdminDeliveryAreaController::class, 'visibility'])->whereNumber('id');

        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{id}', [AdminOrderController::class, 'show'])->whereNumber('id');
        Route::patch('/orders/{id}/status', [AdminOrderController::class, 'status'])->whereNumber('id');
        Route::post('/orders/{id}/notes', [AdminOrderController::class, 'note'])->whereNumber('id');
        Route::post('/orders/{id}/notifications/resend', [AdminOrderController::class, 'resend'])->whereNumber('id');

        Route::get('/card-notes', [CardNoteController::class, 'index']);
        Route::post('/card-notes', [CardNoteController::class, 'store']);
        Route::put('/card-notes/reorder', [CardNoteController::class, 'reorder']);
        Route::get('/card-notes/{cardNote}', [CardNoteController::class, 'show'])->whereNumber('cardNote');
        Route::put('/card-notes/{cardNote}', [CardNoteController::class, 'update'])->whereNumber('cardNote');
        Route::delete('/card-notes/{cardNote}', [CardNoteController::class, 'destroy'])->whereNumber('cardNote');
        Route::patch('/card-notes/{cardNote}/visibility', [CardNoteController::class, 'visibility'])->whereNumber('cardNote');

        Route::get('/hero-scenes', [HeroSceneController::class, 'index']);
        Route::put('/hero-scenes/reorder', [HeroSceneController::class, 'reorder']);
        Route::get('/hero-scenes/{heroScene}', [HeroSceneController::class, 'show'])->whereNumber('heroScene');
        Route::put('/hero-scenes/{heroScene}', [HeroSceneController::class, 'update'])->whereNumber('heroScene');
        Route::post('/hero-scenes/{heroScene}/media/{collection}', [HeroSceneController::class, 'upload'])->whereNumber('heroScene')->where('collection', 'art|icon');

        Route::get('/pages', [PageController::class, 'index']);
        Route::get('/pages/{page}', [PageController::class, 'show'])->whereNumber('page');
        Route::put('/pages/{page}', [PageController::class, 'update'])->whereNumber('page');
        Route::post('/pages/{page}/media/{collection}', [PageController::class, 'upload'])->whereNumber('page')->where('collection', 'og');

        Route::get('/sections', [SectionController::class, 'index']);
        Route::put('/sections/reorder', [SectionController::class, 'reorder']);
        Route::get('/sections/{section}', [SectionController::class, 'show'])->whereNumber('section');
        Route::put('/sections/{section}', [SectionController::class, 'update'])->whereNumber('section');
        Route::patch('/sections/{section}/visibility', [SectionController::class, 'visibility'])->whereNumber('section');
        Route::post('/sections/{section}/media/{collection}', [SectionController::class, 'upload'])->whereNumber('section')->where('collection', 'image|image_mobile');

        Route::get('/sections/{section}/items', [SectionItemController::class, 'index'])->whereNumber('section');
        Route::post('/sections/{section}/items', [SectionItemController::class, 'store'])->whereNumber('section');
        Route::put('/sections/{section}/items/reorder', [SectionItemController::class, 'reorder'])->whereNumber('section');
        Route::put('/sections/{section}/items/{id}', [SectionItemController::class, 'update'])->whereNumber(['section', 'id']);
        Route::delete('/sections/{section}/items/{id}', [SectionItemController::class, 'destroy'])->whereNumber(['section', 'id']);
        Route::post('/sections/{section}/items/{id}/media/image', [SectionItemController::class, 'upload'])->whereNumber(['section', 'id']);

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
