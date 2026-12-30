<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;

/** A cart to price. Names and quantities only: a price sent by the client is never read. */
class QuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            ...self::lineRules(),
            'area_id' => ['sometimes', 'nullable', 'integer'],
        ];
    }

    /** @return array<string, list<mixed>> */
    public static function lineRules(): array
    {
        $name = ['string', 'max:60'];
        $quantity = ['required', 'integer', 'min:1', 'max:99'];

        return [
            'lines' => ['required', 'array', 'list', 'min:1', 'max:30'],
            'lines.*' => ['required', 'array'],
            'lines.*.type' => ['required', 'in:product,custom_box'],
            'lines.*.qty' => $quantity,
            'lines.*.product' => ['required_if:lines.*.type,product', ...$name],
            'lines.*.packaging' => ['required_if:lines.*.type,custom_box', ...$name],
            // A box holds 30 slots at the most, so never more kinds of piece than that.
            'lines.*.items' => ['required_if:lines.*.type,custom_box', 'array', 'list', 'min:1', 'max:30', function (string $attribute, mixed $value, Closure $fail): void {
                $names = array_filter(array_column((array) $value, 'item'), 'is_string');

                if (count($names) !== count(array_unique($names))) {
                    $fail(__('checkout.duplicate_item'));
                }
            }],
            'lines.*.items.*' => ['array'],
            'lines.*.items.*.item' => ['required', ...$name],
            'lines.*.items.*.qty' => $quantity,
            'lines.*.card' => ['required_if:lines.*.type,custom_box', 'array'],
            'lines.*.card.style' => ['required_if:lines.*.type,custom_box', ...$name],
            'lines.*.card.to' => ['sometimes', 'nullable', 'string', 'max:40'],
            'lines.*.card.from' => ['sometimes', 'nullable', 'string', 'max:40'],
            'lines.*.card.message' => ['sometimes', 'nullable', 'string', 'max:240'],
        ];
    }
}
