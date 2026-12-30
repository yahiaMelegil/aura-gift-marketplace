<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * For what anyone may send: a small body only, errors in the visitor's language, and nothing cached.
 */
class PublicWrite
{
    /** A full cart of 30 boxes with their messages fits several times over. */
    public const MAX_BYTES = 32 * 1024;

    public static function useVisitorLanguage(Request $request): void
    {
        app()->setLocale($request->getPreferredLanguage(['ar', 'en']) ?? 'ar');
    }

    public function handle(Request $request, Closure $next): Response
    {
        self::useVisitorLanguage($request);
        abort_if(strlen($request->getContent()) > self::MAX_BYTES, 413);

        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }
}
