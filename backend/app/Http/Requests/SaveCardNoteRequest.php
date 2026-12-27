<?php

namespace App\Http\Requests;

use App\Models\CardNote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveCardNoteRequest extends FormRequest
{
    use ChecksStaleForms, ValidatesTexts;

    public function authorize(): bool
    {
        return Gate::allows($this->route('cardNote') ? 'update' : 'create', CardNote::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'occasion_id' => ['required', 'integer', Rule::exists('occasions', 'id')->whereNull('deleted_at')],
            ...$this->text('recipient', 40, required: true),
            ...$this->text('body', 140, required: true),
            ...$this->text('sender', 30, required: true),
            'is_visible' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only(['occasion_id', 'recipient', 'body', 'sender', 'is_visible']);
    }
}
