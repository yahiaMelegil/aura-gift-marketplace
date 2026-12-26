<?php

namespace App\Http\Requests;

use App\Models\Packaging;

class SavePackagingRequest extends SaveBuilderOptionRequest
{
    protected function optionClass(): string
    {
        return Packaging::class;
    }

    protected function extraRules(): array
    {
        return [
            'description' => ['required', 'array:ar,en'],
            'description.ar' => ['required', 'string', 'max:200'],
            'description.en' => ['required', 'string', 'max:200'],
            'capacity' => ['required', 'integer', 'min:1', 'max:30'],
        ];
    }
}
