<?php

namespace App\Support;

/** What a customer types is kept as plain text, without what cannot be seen but changes how it reads. */
final class PlainText
{
    public static function line(mixed $value): mixed
    {
        return is_string($value) ? trim((string) preg_replace('/\s+/u', ' ', self::clean($value))) : $value;
    }

    public static function block(mixed $value): mixed
    {
        return is_string($value) ? trim(self::clean(str_replace(["\r\n", "\r"], "\n", $value))) : $value;
    }

    private static function clean(string $value): string
    {
        // Control characters other than new lines and tabs, and the marks that turn the direction of text around.
        return (string) preg_replace('/(?![\n\t])\p{Cc}|[\x{200E}\x{200F}\x{061C}\x{202A}-\x{202E}\x{2066}-\x{2069}]/u', '', mb_scrub($value));
    }

    /** Digits in any of the three scripts, spaces and dashes; anything else is left for validation to refuse. */
    public static function phone(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        $latin = strtr(self::clean($value), array_combine(
            [...mb_str_split('٠١٢٣٤٥٦٧٨٩'), ...mb_str_split('۰۱۲۳۴۵۶۷۸۹')],
            [...range('0', '9'), ...range('0', '9')],
        ));

        return (string) preg_replace('/[\s\-().]+/u', '', $latin);
    }
}
