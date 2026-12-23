<?php

namespace App\Services;

use GdImage;
use Illuminate\Validation\ValidationException;

/**
 * Decodes an uploaded picture and writes it again, so nothing but the pixels is stored: no EXIF (location, camera),
 * no comments, no data hidden after the image. A JPEG is turned the way its EXIF orientation says first.
 */
final class ImageSanitizer
{
    /**
     * @return string The path of a new temporary file of the same format. The caller owns it.
     */
    public static function reencode(string $path, string $mime): string
    {
        $image = match ($mime) {
            'image/png' => @imagecreatefrompng($path),
            'image/webp' => @imagecreatefromwebp($path),
            'image/jpeg' => @imagecreatefromjpeg($path),
            default => false,
        };

        if ($image === false) {
            // Damaged, or a kind GD cannot read (an animated WebP).
            throw ValidationException::withMessages(['file' => __('admin.fields.image_unreadable')]);
        }

        if ($mime === 'image/jpeg') {
            $image = self::orient($image, $path);
        }

        imagepalettetotruecolor($image);
        imagealphablending($image, false);
        imagesavealpha($image, true);

        $target = tempnam(sys_get_temp_dir(), 'aura-img-');

        match ($mime) {
            'image/png' => imagepng($image, $target, 6),
            'image/webp' => imagewebp($image, $target, 92),
            default => imagejpeg($image, $target, 92),
        };

        return $target;
    }

    private static function orient(GdImage $image, string $path): GdImage
    {
        $exif = function_exists('exif_read_data') ? @exif_read_data($path) : false;
        $orientation = is_array($exif) ? (int) ($exif['Orientation'] ?? 1) : 1;

        $angle = match ($orientation) {
            3, 4 => 180,
            5, 8 => 90,
            6, 7 => -90,
            default => 0,
        };
        $rotated = $angle === 0 ? $image : (imagerotate($image, $angle, 0) ?: $image);

        if (in_array($orientation, [2, 4, 5, 7], true)) {
            imageflip($rotated, IMG_FLIP_HORIZONTAL);
        }

        return $rotated;
    }
}
