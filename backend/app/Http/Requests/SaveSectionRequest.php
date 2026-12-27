<?php

namespace App\Http\Requests;

use App\Models\Section;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

/** Only the texts this section draws are accepted (SectionRegistry). */
class SaveSectionRequest extends FormRequest
{
    use ChecksStaleForms, ValidatesTexts;

    private const MAX = ['eyebrow' => 60, 'title' => 120, 'body' => 600, 'cta_label' => 40];

    public function authorize(): bool
    {
        return Gate::allows('update', Section::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $section = $this->route('section');
        assert($section instanceof Section);
        $rules = ['is_visible' => ['required', 'boolean'], 'updated_at' => ['sometimes', 'date']];

        foreach (self::MAX as $field => $max) {
            $rules += in_array($field, $section->rules()->fields, true) ? $this->text($field, $max) : [$field => ['prohibited']];
        }

        return $rules;
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only([...array_keys(self::MAX), 'is_visible']);
    }
}
