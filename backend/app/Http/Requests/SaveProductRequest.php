<?php

namespace App\Http\Requests;

use App\Models\Product;
use App\Rules\Slug;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveProductRequest extends FormRequest
{
    use ChecksStaleForms;

    public function authorize(): bool
    {
        $product = $this->route('product');

        return $product instanceof Product ? Gate::allows('update', $product) : Gate::allows('create', Product::class);
    }

    /**
     * The optional parts (badge, brand, contents, occasions) stay as they are when they are not sent.
     *
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $product = $this->route('product');

        return [
            'slug' => ['required', 'string', 'max:60', new Slug, Rule::unique('products', 'slug')->ignore($product instanceof Product ? $product->id : null)],
            'name' => ['required', 'array:ar,en'],
            'name.ar' => ['required', 'string', 'max:80'],
            'name.en' => ['required', 'string', 'max:80'],
            'description' => ['required', 'array:ar,en'],
            'description.ar' => ['required', 'string', 'max:500'],
            'description.en' => ['required', 'string', 'max:500'],
            // Whole agorot, up to a million shekels: the column and the carts stay far from overflow.
            'price_agorot' => ['required', 'integer', 'min:0', 'max:100000000'],
            'badge' => ['sometimes', 'nullable', 'array:ar,en'],
            'badge.ar' => ['required_with:badge', 'string', 'max:30'],
            'badge.en' => ['required_with:badge', 'string', 'max:30'],
            'brand' => ['sometimes', 'nullable', 'array:ar,en'],
            'brand.ar' => ['required_with:brand', 'string', 'max:40'],
            'brand.en' => ['required_with:brand', 'string', 'max:40'],
            'contents' => ['sometimes', 'array', 'max:30'],
            'contents.*' => ['array:ar,en'],
            'contents.*.ar' => ['required', 'string', 'max:80'],
            'contents.*.en' => ['required', 'string', 'max:80'],
            'is_available' => ['required', 'boolean'],
            'occasion_ids' => ['sometimes', 'array', 'max:50'],
            'occasion_ids.*' => ['integer', 'distinct', Rule::exists('occasions', 'id')->whereNull('deleted_at')],
            'is_visible' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['slug.unique' => __('admin.fields.slug_taken')];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        $values = $this->safe()->only(['slug', 'name', 'description', 'price_agorot', 'badge', 'brand', 'contents', 'is_available', 'is_visible']);

        if (isset($values['contents'])) {
            $values['contents'] = array_values($values['contents']);
        }

        return $values;
    }

    /** @return list<int>|null Null: not sent, so the links stay. */
    public function occasionIds(): ?array
    {
        return $this->has('occasion_ids') ? array_values(array_map('intval', (array) $this->validated('occasion_ids'))) : null;
    }
}
