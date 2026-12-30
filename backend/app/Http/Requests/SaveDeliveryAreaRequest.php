<?php

namespace App\Http\Requests;

use App\Models\DeliveryArea;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveDeliveryAreaRequest extends FormRequest
{
    use ChecksStaleForms;

    public function authorize(): bool
    {
        return Gate::allows($this->route('id') === null ? 'create' : 'update', DeliveryArea::class);
    }

    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'array:ar,en'],
            'name.ar' => ['required', 'string', 'max:60'],
            'name.en' => ['required', 'string', 'max:60'],
            'fee_agorot' => ['required', 'integer', 'min:0', 'max:100000000'],
            'is_active' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->except(['updated_at']);
    }
}
