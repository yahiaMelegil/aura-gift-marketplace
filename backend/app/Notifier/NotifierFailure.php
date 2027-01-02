<?php

namespace App\Notifier;

use RuntimeException;

/**
 * Why a message did not go, as a code of ours. It deliberately has no previous exception and no provider text:
 * an HTTP client's message holds the address, and Telegram's address holds the token.
 */
final class NotifierFailure extends RuntimeException
{
    public function __construct(
        public readonly string $reason,
        /** Trying again cannot help. */
        public readonly bool $permanent = false,
        /** Seconds the provider asked to wait. */
        public readonly ?int $retryAfter = null,
    ) {
        parent::__construct($reason);
    }
}
