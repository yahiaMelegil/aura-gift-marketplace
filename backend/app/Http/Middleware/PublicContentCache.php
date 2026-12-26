<?php

namespace App\Http\Middleware;

use App\Services\ContentVersion;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cache headers of the public content: an ETag from the content version, so an unchanged response is a 304 that
 * costs one query. The media address is part of it, because changing it changes the body and not the content.
 */
class PublicContentCache
{
    public function handle(Request $request, Closure $next): Response
    {
        $etag = sha1(ContentVersion::current().'|'.$request->path().'|'.(is_string($request->query('occasion')) ? $request->query('occasion') : '').'|'.config('filesystems.disks.media.url'));

        $probe = new Response;
        $probe->setEtag($etag);
        $this->addHeaders($probe);

        if ($probe->isNotModified($request)) {
            return $probe;
        }

        $response = $next($request);

        if ($response->isSuccessful()) {
            $response->setEtag($etag);
            $this->addHeaders($response);
        }

        return $response;
    }

    private function addHeaders(Response $response): void
    {
        $response->headers->set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    }
}
