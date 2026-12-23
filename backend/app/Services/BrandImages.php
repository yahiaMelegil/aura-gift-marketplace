<?php

namespace App\Services;

use App\Enums\BrandImage;
use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * Stores the logo and monogram, and describes them the way the contract's `Image` does.
 */
final class BrandImages
{
    public static function store(BrandImage $kind, UploadedFile $file): Media
    {
        $mime = (string) $file->getMimeType();
        $clean = ImageSanitizer::reencode($file->getRealPath(), $mime);

        try {
            [$width, $height] = getimagesize($clean) ?: [0, 0];
            // Named after its content: /media is cached for a year.
            $name = $kind->value.'-'.substr((string) hash_file('sha256', $clean), 0, 12).'.'.($mime === 'image/png' ? 'png' : 'webp');

            $media = Setting::brand()->addMedia($clean)
                ->usingFileName($name)
                ->usingName($kind->value)
                ->withCustomProperties(['width' => $width, 'height' => $height])
                ->toMediaCollection($kind->value);
        } finally {
            if (is_file($clean)) {
                unlink($clean);
            }
        }

        [$servedWidth, $servedHeight] = getimagesize($media->getPath($kind->conversion())) ?: [0, 0];
        $media->setCustomProperty('served', ['width' => $servedWidth, 'height' => $servedHeight])->save();

        return $media;
    }

    /**
     * @return array<string, array<string, mixed>|null> One entry per picture; null when none was uploaded.
     */
    public static function all(): array
    {
        $brand = Setting::query()->where('key', 'brand')->with('media')->first();
        $images = [];

        foreach (BrandImage::cases() as $kind) {
            $media = $brand?->getFirstMedia($kind->value);
            $images[$kind->value] = $media ? self::describe($kind, $media) : null;
        }

        return $images;
    }

    /**
     * @return array<string, mixed>
     */
    public static function describe(BrandImage $kind, Media $media): array
    {
        $served = [
            'url' => $media->getUrl($kind->conversion()),
            'width' => (int) $media->getCustomProperty('served.width'),
            'height' => (int) $media->getCustomProperty('served.height'),
        ];

        return ['id' => $media->getKey(), ...$served, 'alt' => null, 'variants' => [$served]];
    }
}
