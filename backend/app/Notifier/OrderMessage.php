<?php

namespace App\Notifier;

/**
 * What the owner is told. The number, total and link are also given apart, for a provider that only accepts an
 * approved template with its own blanks.
 */
final class OrderMessage
{
    public function __construct(
        public readonly string $number,
        public readonly int $totalAgorot,
        public readonly ?string $url,
        public readonly string $text,
    ) {}
}
