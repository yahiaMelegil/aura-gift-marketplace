<?php

namespace App\Http\Controllers;

use App\Models\DeliveryArea;
use Illuminate\Http\JsonResponse;

/** The areas an order can go to. */
class DeliveryAreaController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return new JsonResponse(['data' => DeliveryArea::query()->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->map(fn (DeliveryArea $area) => ['id' => $area->id, 'name' => $area->texts(), 'fee_agorot' => $area->fee_agorot])
            ->all()]);
    }
}
