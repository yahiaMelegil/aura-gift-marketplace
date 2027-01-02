<?php

namespace App\Events;

use App\Models\Order;

/** Raised after the order is saved for good. QueueOrderNotification sends the owner's notification. */
final class OrderPlaced
{
    public function __construct(public readonly Order $order) {}
}
