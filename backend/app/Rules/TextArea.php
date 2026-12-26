<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** The margins of the card's writing area must leave some of the card to write on. */
final class TextArea implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $sum = fn (string $a, string $b): float => (float) ($value[$a] ?? 0) + (float) ($value[$b] ?? 0);

        if (is_array($value) && ($sum('top', 'bottom') > 90 || $sum('left', 'right') > 90)) {
            $fail(__('admin.fields.text_area'));
        }
    }
}
