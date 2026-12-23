<?php

namespace App\Http\Requests;

use App\Models\Setting;
use App\Services\SiteSettings;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

/** The whole settings form at once. Contact fields may be empty: the site hides empty ones. */
class SaveSettingsRequest extends FormRequest
{
    private const PHONE = 'regex:/^\+?[0-9 ()-]{6,20}$/';

    public function authorize(): bool
    {
        return Gate::allows('update', Setting::class);
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        $money = ['required', 'integer', 'min:0', 'max:100000000'];

        return [
            'platform_name' => ['required', 'array:ar,en'],
            'platform_name.ar' => ['required', 'string', 'max:60'],
            'platform_name.en' => ['required', 'string', 'max:60'],
            'footer_lead' => ['required', 'array:ar,en'],
            'footer_lead.ar' => ['required', 'string', 'max:200'],
            'footer_lead.en' => ['required', 'string', 'max:200'],
            'phone' => ['present', 'nullable', 'string', self::PHONE],
            'email' => ['present', 'nullable', 'string', 'email', 'max:190'],
            // A handle only: the site builds the address itself, so no other link can be stored.
            'instagram' => ['present', 'nullable', 'string', 'regex:/^@?[A-Za-z0-9._]{1,30}$/'],
            'whatsapp' => ['present', 'nullable', 'string', self::PHONE],
            'free_delivery_threshold_agorot' => $money,
            'default_delivery_fee_agorot' => $money,
            'order_notification_phone' => ['present', 'nullable', 'string', self::PHONE],
        ];
    }

    /**
     * The values in the types they are stored in (an empty field arrives as null).
     *
     * @return array<string, mixed>
     */
    public function settings(): array
    {
        $values = [];

        foreach (SiteSettings::EDITABLE as $key) {
            $value = $this->validated($key);
            $values[$key] = str_ends_with($key, '_agorot') ? (int) $value : ($value ?? '');
        }

        return $values;
    }
}
