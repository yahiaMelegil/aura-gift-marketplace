<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Lowercase Latin words joined by hyphens: it goes into addresses such as `?occasion=thank-you`. */
final class Slug implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $value) !== 1) {
            $fail(__('admin.fields.slug'));
        }
    }
}
