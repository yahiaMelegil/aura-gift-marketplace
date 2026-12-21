<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Says whether the API is up and can reach its database. Used by the deployment, never cached.
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('select 1');
            $database = 'ok';
        } catch (Throwable) {
            // The reason stays in the log; the answer never shows connection details.
            report(new \RuntimeException('Health check: the database is not reachable.'));
            $database = 'down';
        }

        return response()
            ->json(['status' => $database === 'ok' ? 'ok' : 'degraded', 'database' => $database], $database === 'ok' ? 200 : 503)
            ->header('Cache-Control', 'no-store');
    }
}
