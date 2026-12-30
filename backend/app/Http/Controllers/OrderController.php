<?php

namespace App\Http\Controllers;

use App\Http\Requests\OrderRequest;
use App\Models\Order;
use App\Models\OrderLine;
use App\Services\PlaceOrder;
use Illuminate\Http\JsonResponse;

/** A guest's order, cash on delivery. The answer holds nothing personal. */
class OrderController extends Controller
{
    public function __invoke(OrderRequest $request): JsonResponse
    {
        ['order' => $order, 'created' => $created] = PlaceOrder::place($request->validated(), (string) $request->ip());

        return new JsonResponse(['data' => [
            'number' => $order->number,
            'status' => $order->status->value,
            'quote' => $this->quote($order),
        ]], $created ? 201 : 200);
    }

    /** @return array<string, mixed> */
    private function quote(Order $order): array
    {
        return [
            'lines' => $order->lines->map(fn (OrderLine $line) => $line->only(['type', 'name', 'unit_price_agorot', 'qty', 'line_total_agorot']))->all(),
            'subtotal_agorot' => $order->subtotal_agorot,
            'delivery_fee_agorot' => $order->delivery_fee_agorot,
            'total_agorot' => $order->total_agorot,
        ];
    }
}
