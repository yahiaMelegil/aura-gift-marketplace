<?php

namespace App\Http\Requests;

use App\Models\Section;
use App\Models\SectionItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveSectionItemRequest extends FormRequest
{
    use ValidatesTexts;

    private const MAX = ['title' => 80, 'text' => 400];

    public function authorize(): bool
    {
        return Gate::allows($this->route('id') === null ? 'create' : 'update', SectionItem::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $section = $this->route('section');
        assert($section instanceof Section);
        $rules = ['is_visible' => ['required', 'boolean']];

        foreach (self::MAX as $field => $max) {
            $rules += in_array($field, $section->rules()->itemFields, true)
                ? $this->text($field, $max, required: true)
                : [$field => ['prohibited']];
        }

        return $rules;
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only([...array_keys(self::MAX), 'is_visible']);
    }
}
