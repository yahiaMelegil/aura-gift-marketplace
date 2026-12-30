<?php

namespace App\Http\Requests;

use App\Support\PlainText;
use Illuminate\Foundation\Http\FormRequest;

/** A guest's order. Texts are cleaned before they are checked, so a name of invisible marks is no name. */
class OrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $clean = [];

        foreach (['customer_name' => 'line', 'recipient_name' => 'line', 'address' => 'block', 'notes' => 'block', 'phone' => 'phone', 'recipient_phone' => 'phone'] as $field => $kind) {
            if ($this->has($field)) {
                $clean[$field] = PlainText::{$kind}($this->input($field));
            }
        }

        $lines = $this->input('lines');

        if (is_array($lines)) {
            foreach ($lines as &$line) {
                if (is_array($line) && is_array($line['card'] ?? null)) {
                    foreach (['to' => 'line', 'from' => 'line', 'message' => 'block'] as $field => $kind) {
                        if (isset($line['card'][$field])) {
                            $line['card'][$field] = PlainText::{$kind}($line['card'][$field]);
                        }
                    }
                }
            }

            $clean['lines'] = $lines;
        }

        $this->merge([...$clean, 'idempotency_key' => $this->header('Idempotency-Key')]);
    }

    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        $today = now(config('orders.timezone'))->startOfDay();
        $phone = ['required', 'string', 'regex:/^\+?[0-9]{9,15}$/'];

        return [
            ...QuoteRequest::lineRules(),
            'idempotency_key' => ['required', 'uuid'],
            'area_id' => ['required', 'integer'],
            'customer_name' => ['required', 'string', 'max:120'],
            'phone' => $phone,
            'recipient_name' => ['required', 'string', 'max:120'],
            'recipient_phone' => $phone,
            'preferred_delivery_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:'.$today->toDateString(), 'before_or_equal:'.$today->addDays(config('orders.delivery_date_days_ahead'))->toDateString()],
            'address' => ['required', 'string', 'max:500'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:500'],
            'lang' => ['required', 'in:ar,en'],
            'expected_total_agorot' => ['required', 'integer', 'min:0'],
            // Hidden on the page: only a script fills it.
            'website' => ['prohibited'],
        ];
    }
}
