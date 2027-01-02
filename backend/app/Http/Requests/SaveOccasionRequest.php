<?php

namespace App\Http\Requests;

use App\Models\Occasion;
use App\Rules\Slug;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveOccasionRequest extends FormRequest
{
    use ChecksStaleForms;

    public function authorize(): bool
    {
        $occasion = $this->route('occasion');

        return $occasion instanceof Occasion ? Gate::allows('update', $occasion) : Gate::allows('create', Occasion::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $occasion = $this->route('occasion');

        return [
            // Set once: links to the catalog carry it. A deleted occasion keeps its own.
            'slug' => ['required', 'string', 'max:60', new Slug, $occasion instanceof Occasion ? Rule::in([$occasion->slug]) : Rule::unique('occasions', 'slug')],
            'name' => ['required', 'array:ar,en'],
            'name.ar' => ['required', 'string', 'max:40'],
            'name.en' => ['required', 'string', 'max:40'],
            'is_visible' => ['required', 'boolean'],
            // Kept as it is when not sent; a new occasion is on the home page.
            'show_on_home' => ['sometimes', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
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
        return $this->safe()->only(['slug', 'name', 'is_visible', 'show_on_home']);
    }
}
