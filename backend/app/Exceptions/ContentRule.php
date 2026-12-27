<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/** The layout needs what the request would take away. `$reason` is the error's code. */
final class ContentRule extends ConflictHttpException
{
    public function __construct(public readonly string $reason)
    {
        parent::__construct();
    }
}
