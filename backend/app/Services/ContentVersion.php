<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\DB;

/**
 * One number that grows with every change of public content. The public responses build their ETag from it.
 */
final class ContentVersion
{
    public static function current(): int
    {
        return (int) Setting::query()->where('key', 'content_version')->first()?->value;
    }

    public static function bump(): void
    {
        DB::transaction(function (): void {
            $setting = Setting::query()->where('key', 'content_version')->lockForUpdate()->first()
                ?? new Setting(['key' => 'content_version', 'is_public' => true]);

            $setting->value = (int) $setting->value + 1;
            $setting->save();
        });
    }
}
