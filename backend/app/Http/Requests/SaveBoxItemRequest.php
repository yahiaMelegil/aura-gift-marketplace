<?php

namespace App\Http\Requests;

use App\Models\BoxItem;

class SaveBoxItemRequest extends SaveBuilderOptionRequest
{
    protected function optionClass(): string
    {
        return BoxItem::class;
    }

    protected function extraRules(): array
    {
        return [
            // Kept as it is when not sent.
            'kind' => ['sometimes', 'nullable', 'array:ar,en'],
            'kind.ar' => ['required_with:kind', 'string', 'max:40'],
            'kind.en' => ['required_with:kind', 'string', 'max:40'],
            'slots' => ['required', 'integer', 'min:1', 'max:30'],
            'is_available' => ['required', 'boolean'],
        ];
    }
}
