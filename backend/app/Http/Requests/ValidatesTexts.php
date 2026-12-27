<?php

namespace App\Http\Requests;

use App\Rules\Placeholders;

/** A text in both languages. An empty one is sent as null. */
trait ValidatesTexts
{
    /** @return array<string, list<mixed>> */
    protected function text(string $field, int $max, bool $required = false): array
    {
        $language = ["required_with:{$field}", 'string', "max:{$max}", new Placeholders];

        return [
            $field => [...($required ? ['required'] : ['sometimes', 'nullable']), 'array:ar,en', 'required_array_keys:ar,en'],
            "{$field}.ar" => $language,
            "{$field}.en" => $language,
        ];
    }
}
