<?php

namespace App\Http\Controllers;

use App\Http\Requests\QuoteRequest;
use App\Services\Pricing;
use Illuminate\Http\JsonResponse;

/** Prices a cart without saving anything. */
class QuoteController extends Controller
{
    public function __invoke(QuoteRequest $request): JsonResponse
    {
        $area = $request->validated('area_id');
        $quote = Pricing::quote($request->validated('lines'), $area === null ? null : (int) $area);

        return new JsonResponse(['data' => Pricing::answer($quote)]);
    }
}
