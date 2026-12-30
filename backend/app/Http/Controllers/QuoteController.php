<?php

namespace App\Http\Controllers;

use App\Http\Requests\QuoteRequest;
use App\Services\Pricing;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

/** Prices a cart without saving anything. */
class QuoteController extends Controller
{
    public function __invoke(QuoteRequest $request): JsonResponse
    {
        $area = $request->validated('area_id');
        $quote = Pricing::quote($request->validated('lines'), $area === null ? null : (int) $area);

        return new JsonResponse(['data' => [
            'lines' => array_map(fn (array $line) => Arr::except($line, ['product', 'box']), $quote['lines']),
            ...Arr::only($quote, ['subtotal_agorot', 'delivery_fee_agorot', 'total_agorot']),
        ]]);
    }
}
