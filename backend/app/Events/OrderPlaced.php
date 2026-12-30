<?php

namespace App\Events;

use App\Models\Order;

/** Raised after the order is saved for good. The owner's notification listens to it in stage 9. */
final class OrderPlaced
{
    public function __construct(public readonly Order $order) {}
}
