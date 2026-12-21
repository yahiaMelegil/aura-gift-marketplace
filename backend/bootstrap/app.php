<?php

use App\Http\ApiErrors;
use App\Http\Middleware\AdminResponseHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\CheckForAnyAbility;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The API is stateless: Bearer tokens only, no cookies, no sessions, no CSRF.
        // An unauthenticated API call is a 401 JSON answer, never a redirect to a login page that does not exist.
        $middleware->redirectGuestsTo(fn () => null);

        $middleware->alias(['ability' => CheckForAnyAbility::class]);

        // Global (not on the routes) so even an unknown /api/v1/admin/* path gets the admin headers.
        $middleware->append(AdminResponseHeaders::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Every error under /api answers with JSON, whatever the client asks for.
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // ...and with the contract's error body: {message, code, errors?}.
        $exceptions->render(fn (Throwable $e, Request $request) => ApiErrors::render($e, $request));
    })->create();
