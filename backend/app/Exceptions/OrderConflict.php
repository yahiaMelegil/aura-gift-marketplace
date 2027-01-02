<?php

namespace App\Exceptions;

use Exception;

/** A 409 of the order flow: idempotency_conflict, stale_status, transition_not_allowed or notification_pending. */
final class OrderConflict extends Exception
{
    public function __construct(public readonly string $reason)
    {
        parent::__construct($reason);
    }
}
