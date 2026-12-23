<?php

namespace App\Http\Requests;

use App\Enums\MenuLocation;
use App\Enums\RouteKey;
use App\Models\MenuLink;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveMenuLinkRequest extends FormRequest
{
    public function authorize(): bool
    {
        $link = $this->route('menuLink');

        return $link instanceof MenuLink ? Gate::allows('update', $link) : Gate::allows('create', MenuLink::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $link = $this->route('menuLink');

        return [
            'location' => ['required', Rule::enum(MenuLocation::class)],
            'route_key' => [
                'required',
                Rule::enum(RouteKey::class),
                // A page appears once in each menu.
                Rule::unique('menu_links', 'route_key')
                    ->where('location', (string) $this->input('location'))
                    ->ignore($link instanceof MenuLink ? $link->id : null),
            ],
            'label' => ['required', 'array:ar,en'],
            'label.ar' => ['required', 'string', 'max:40'],
            'label.en' => ['required', 'string', 'max:40'],
            'is_visible' => ['required', 'boolean'],
            'updated_at' => ['sometimes', 'date'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['route_key.unique' => __('admin.fields.route_taken')];
    }

    /** @return array<string, mixed> */
    public function attributesToSave(): array
    {
        return $this->safe()->only(['location', 'route_key', 'label', 'is_visible']);
    }

    /** Someone else saved it since this form was opened. */
    public function isStale(MenuLink $link): bool
    {
        $seen = $this->validated('updated_at');

        return is_string($seen) && Carbon::parse($seen)->getTimestamp() !== $link->updated_at->getTimestamp();
    }
}
