<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** The only thing the site fills into a text is the free delivery amount. Any other braces are a mistake. */
final class Placeholders implements ValidationRule
{
    private const ALLOWED = ['{free_delivery}'];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value) && preg_match('/[{}]/', str_replace(self::ALLOWED, '', $value))) {
            $fail(__('admin.fields.placeholder'));
        }
    }
}
