<?php

namespace App\Services;

use App\Models\Setting;

/**
 * Reads and writes the editable settings. The keys and who may see them are fixed here and in ContentSeeder.
 */
final class SiteSettings
{
    /** What the admin screen edits. */
    public const EDITABLE = [
        'platform_name', 'footer_lead', 'phone', 'email', 'instagram', 'whatsapp',
        'free_delivery_threshold_agorot', 'default_delivery_fee_agorot', 'order_notification_phone',
    ];

    /** What anyone may read at /settings. The delivery fee is the default one until delivery areas exist (stage 8). */
    public const CONTACT = [
        'phone', 'email', 'instagram', 'whatsapp', 'free_delivery_threshold_agorot', 'default_delivery_fee_agorot',
    ];

    /**
     * @param  list<string>  $keys
     * @return array<string, mixed>
     */
    public static function only(array $keys): array
    {
        $stored = Setting::query()->whereIn('key', $keys)->get()->keyBy('key');
        $values = [];

        foreach ($keys as $key) {
            $values[$key] = $stored->get($key)?->value;
        }

        return $values;
    }

    /**
     * Saves the values that differ and returns them as {from, to} for the audit trail.
     *
     * @param  array<string, mixed>  $values
     * @return array<string, array{from: mixed, to: mixed}>
     */
    public static function update(array $values): array
    {
        $changes = [];
        $stored = Setting::query()->whereIn('key', array_keys($values))->lockForUpdate()->get()->keyBy('key');

        foreach ($values as $key => $value) {
            $setting = $stored->get($key) ?? new Setting(['key' => $key, 'is_public' => false]);

            // Loose comparison: MySQL does not keep the order of the keys in a JSON object.
            if ($setting->exists && $setting->value == $value && gettype($setting->value) === gettype($value)) {
                continue;
            }

            $changes[$key] = ['from' => $setting->value, 'to' => $value];
            $setting->value = $value;
            $setting->save();
        }

        return $changes;
    }
}
