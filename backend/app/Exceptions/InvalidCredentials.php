<?php

namespace App\Exceptions;

use Illuminate\Validation\ValidationException;

/**
 * Wrong email, wrong password or a deactivated account: one answer for all three, so nobody can learn
 * whether an email has an account.
 */
class InvalidCredentials extends ValidationException
{
    public static function make(): static
    {
        return static::withMessages(['email' => [__('admin.invalid_credentials')]]);
    }
}
