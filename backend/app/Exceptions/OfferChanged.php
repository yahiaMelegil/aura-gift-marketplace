<?php

namespace App\Exceptions;

use Exception;

/**
 * What was chosen is no longer offered as chosen. Each problem says where and why in a way the site can act on,
 * beside the translated message.
 */
final class OfferChanged extends Exception
{
    /**
     * @param  list<array{line: int|null, field: string, reason: string, message: string}>  $found
     */
    public function __construct(private readonly array $found)
    {
        parent::__construct('offer_changed');
        $this->problems = array_map(fn (array $problem) => ['line' => $problem['line'], 'field' => $problem['field'], 'reason' => $problem['reason']], $found);
    }

    /** @var list<array{line: int|null, field: string, reason: string}> */
    public readonly array $problems;

    /** @return array<string, list<string>> */
    public function errors(): array
    {
        $errors = [];

        foreach ($this->found as $problem) {
            $errors[$problem['field']][] = $problem['message'];
        }

        return $errors;
    }
}
