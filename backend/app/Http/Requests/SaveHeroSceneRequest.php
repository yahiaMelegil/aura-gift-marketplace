<?php

namespace App\Http\Requests;

use App\Models\HeroScene;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveHeroSceneRequest extends FormRequest
{
    use ChecksStaleForms, ValidatesTexts;

    public function authorize(): bool
    {
        return Gate::allows('update', HeroScene::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            ...$this->text('label', 40, required: true),
            ...$this->text('message', 60, required: true),
            ...$this->text('alt', 200, required: true),
            'occasion_id' => ['sometimes', 'nullable', 'integer', Rule::exists('occasions', 'id')->whereNull('deleted_at')],
            'card_x' => ['required', 'numeric', 'between:0,100'],
            'card_y' => ['required', 'numeric', 'between:0,100'],
            'card_rotate' => ['required', 'numeric', 'between:-45,45'],
            'tint_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only(['label', 'message', 'alt', 'occasion_id', 'card_x', 'card_y', 'card_rotate', 'tint_color']);
    }
}
