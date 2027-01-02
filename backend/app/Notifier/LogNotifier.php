<?php

namespace App\Notifier;

use Closure;
use Illuminate\Support\Facades\Log;

/** Writes to the log instead of sending. The message itself is written on a developer's computer only. */
final class LogNotifier implements OrderNotifier
{
    public function channel(): string
    {
        return 'log';
    }

    public function send(OrderMessage $message, int $skip, Closure $arrived): void
    {
        Log::info('Order notification', [
            'number' => $message->number,
            ...(app()->isLocal() ? ['text' => $message->text] : []),
        ]);
        $arrived(1, null);
    }
}
