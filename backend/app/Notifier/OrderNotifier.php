<?php

namespace App\Notifier;

use Closure;

/** One way of telling the owner about an order. */
interface OrderNotifier
{
    public function channel(): string;

    /**
     * @param  int  $skip  Parts of a long message that already arrived.
     * @param  Closure(int $sent, ?string $id): void  $arrived  Called after each part that arrives.
     *
     * @throws NotifierFailure The only thing it may throw, and it carries no provider text.
     */
    public function send(OrderMessage $message, int $skip, Closure $arrived): void;
}
