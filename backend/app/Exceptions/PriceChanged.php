<?php

namespace App\Exceptions;

use Exception;

/** The total is not the one the customer agreed to: nothing is ordered until they see the new one. */
final class PriceChanged extends Exception
{
    /** @param  array<string, mixed>  $quote  As the contract's Quote. */
    public function __construct(public readonly array $quote)
    {
        parent::__construct('price_changed');
    }
}
