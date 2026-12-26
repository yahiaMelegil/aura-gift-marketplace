<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/** The builder cannot work without a packaging and a card design: the last one shown stays shown. */
final class LastVisibleOption extends ConflictHttpException
{
    public function __construct(public readonly string $kind)
    {
        parent::__construct();
    }
}
