<?php

namespace App\Http;

use App\Exceptions\ContentRule;
use App\Exceptions\InvalidCredentials;
use App\Exceptions\LastVisibleOption;
use App\Exceptions\OfferChanged;
use App\Exceptions\OrderConflict;
use App\Exceptions\PriceChanged;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/**
 * Turns an exception into the contract's error body: {message, code, errors?}.
 * Unknown exceptions are left to Laravel, so a real bug still shows as a 500 with its report.
 */
final class ApiErrors
{
    private const CODES = [
        401 => 'unauthenticated',
        403 => 'forbidden',
        404 => 'not_found',
        405 => 'method_not_allowed',
        409 => 'conflict',
        413 => 'payload_too_large',
        422 => 'validation_failed',
        429 => 'too_many_requests',
    ];

    public static function render(Throwable $e, Request $request): ?JsonResponse
    {
        if (! $request->is('api/*')) {
            return null;
        }

        return match (true) {

            $e instanceof PriceChanged => new JsonResponse(['message' => __('checkout.price_changed'), 'code' => 'price_changed', 'quote' => $e->quote], 409),
            $e instanceof OrderConflict => new JsonResponse(['message' => __('checkout.'.$e->reason), 'code' => $e->reason], 409),
            $e instanceof OfferChanged => new JsonResponse(['message' => __('admin.validation_failed'), 'code' => 'validation_failed', 'errors' => $e->errors(), 'problems' => $e->problems], 422),
            $e instanceof ValidationException => self::body(422, $e->errors(), [], null, $e instanceof InvalidCredentials ? 'invalid_credentials' : null),
            $e instanceof AuthenticationException => self::body(401),
            $e instanceof AuthorizationException => self::body(403),
            $e instanceof ModelNotFoundException => self::body(404),
            // Its own code: the panel also gets a 409 for a form someone else has saved.
            $e instanceof LastVisibleOption => new JsonResponse(['message' => __('admin.last_visible.'.$e->kind), 'code' => 'last_visible'], 409),
            $e instanceof ContentRule => new JsonResponse(['message' => __('admin.content_rule.'.$e->reason), 'code' => $e->reason], 409),
            $e instanceof HttpExceptionInterface => self::body($e->getStatusCode(), null, $e->getHeaders(), $e->getMessage()),
            default => null,
        };
    }

    /**
     * @param  array<string, array<int, string>>|null  $errors
     * @param  array<string, mixed>  $headers
     */
    private static function body(int $status, ?array $errors = null, array $headers = [], ?string $message = null, ?string $override = null): JsonResponse
    {
        $code = $override ?? self::CODES[$status] ?? 'error';
        $known = isset(self::CODES[$status]);
        $key = self::CODES[$status] ?? null;

        $body = [
            'message' => $override === 'invalid_credentials' ? __('admin.invalid_credentials') : ($known ? __('admin.'.$key) : ($message ?: __('admin.server_error'))),
            'code' => $code,
        ];

        if ($errors !== null) {
            $body['errors'] = $errors;
        }

        return new JsonResponse($body, $status, array_filter($headers, fn ($k) => in_array(strtolower($k), ['retry-after', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'allow'], true), ARRAY_FILTER_USE_KEY));
    }
}
