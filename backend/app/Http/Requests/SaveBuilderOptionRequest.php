<?php

namespace App\Http\Requests;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Rules\Slug;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** The form of a builder option: the parts the three kinds share, plus each kind's own. */
abstract class SaveBuilderOptionRequest extends FormRequest
{
    use ChecksStaleForms;

    /** @return class-string<Packaging|BoxItem|CardStyle> */
    abstract protected function optionClass(): string;

    /** @return array<string, list<mixed>> */
    abstract protected function extraRules(): array;

    public function authorize(): bool
    {
        return Gate::allows($this->route('id') === null ? 'create' : 'update', $this->optionClass());
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $table = (new ($this->optionClass()))->getTable();
        $id = $this->route('id');
        $slug = $id === null ? null : $this->optionClass()::query()->findOrFail($id)->slug;

        return [
            // Set once: carts and orders name the option by it. A deleted record keeps its slug.
            'slug' => ['required', 'string', 'max:60', new Slug, $slug === null ? Rule::unique($table, 'slug') : Rule::in([$slug])],
            'name' => ['required', 'array:ar,en'],
            'name.ar' => ['required', 'string', 'max:60'],
            'name.en' => ['required', 'string', 'max:60'],
            // Whole agorot, up to a million shekels.
            'price_agorot' => ['required', 'integer', 'min:0', 'max:100000000'],
            'is_visible' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
            ...$this->extraRules(),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['slug.unique' => __('admin.fields.slug_taken'), 'slug.in' => __('admin.fields.slug_locked')];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->except(['updated_at']);
    }
}
