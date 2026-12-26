<?php

namespace App\Http\Requests;

use App\Models\CardStyle;
use App\Rules\TextArea;

class SaveCardStyleRequest extends SaveBuilderOptionRequest
{
    protected function optionClass(): string
    {
        return CardStyle::class;
    }

    protected function extraRules(): array
    {
        return [
            'bg_color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'ink_color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'text_area' => ['required', 'array:top,right,bottom,left', new TextArea],
            'text_area.top' => ['required', 'numeric', 'between:0,90'],
            'text_area.right' => ['required', 'numeric', 'between:0,90'],
            'text_area.bottom' => ['required', 'numeric', 'between:0,90'],
            'text_area.left' => ['required', 'numeric', 'between:0,90'],
        ];
    }
}
