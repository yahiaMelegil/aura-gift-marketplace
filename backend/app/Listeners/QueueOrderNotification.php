<?php

namespace App\Listeners;

use App\Events\OrderPlaced;
use App\Jobs\SendOrderNotification;
use App\Models\OrderNotification;
use Illuminate\Support\Facades\Log;
use Throwable;

/** The row was saved with the order; here it is put on the queue. The order is already made: nothing may fail it. */
final class QueueOrderNotification
{
    public function handle(OrderPlaced $event): void
    {
        try {
            $id = OrderNotification::query()->where('order_id', $event->order->id)->value('id');

            if ($id !== null) {
                SendOrderNotification::dispatch((int) $id);
            }
        } catch (Throwable $e) {
            // notify:retry-pending picks the row up.
            Log::error('Order notification not queued', ['order' => $event->order->id, 'exception' => $e::class]);
        }
    }
}
