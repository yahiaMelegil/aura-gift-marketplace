<?php

namespace App\Http\Requests;

use App\Models\Page;
use App\Rules\Placeholders;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Validator;

class SavePageRequest extends FormRequest
{
    use ChecksStaleForms, ValidatesTexts;

    public function authorize(): bool
    {
        return Gate::allows('update', Page::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $line = ['required', 'string', 'max:5000', new Placeholders];

        return [
            ...$this->text('title', 80, required: true),
            ...$this->text('lead', 300),
            'blocks' => ['sometimes', 'nullable', 'array', 'list', 'max:200'],
            'blocks.*' => ['array:type,text'],
            'blocks.*.type' => ['required', 'in:heading,paragraph,list'],
            'blocks.*.text' => ['required', 'array:ar,en', 'required_array_keys:ar,en'],
            'blocks.*.text.ar' => $line,
            'blocks.*.text.en' => $line,
            ...$this->text('seo_title', 80),
            ...$this->text('seo_description', 200),
            'is_visible' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /** @return list<callable> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $page = $this->route('page');

            if ($page instanceof Page && ! $page->key->canHide() && ! $this->boolean('is_visible')) {
                $validator->errors()->add('is_visible', __('admin.fields.page_not_hideable'));
            }
        }];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only(['title', 'lead', 'blocks', 'seo_title', 'seo_description', 'is_visible']);
    }
}
