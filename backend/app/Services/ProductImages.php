<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Http\UploadedFile;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * The gallery of a ready-made box, described the way the contract's `Image` does.
 */
final class ProductImages
{
    public const GALLERY = 'gallery';

    /** @var array<string, array{int, int}> The first one is the picture's main address. */
    public const SIZES = [
        'w720' => [720, 720],
        'w600' => [600, 600],
        'w480' => [480, 360],
        'w116' => [116, 80],
    ];

    /**
     * @param  array{ar: string, en: string}|null  $alt
     */
    public static function store(Product $product, UploadedFile $file, ?array $alt): Media
    {
        $mime = (string) $file->getMimeType();
        $clean = ImageSanitizer::reencode($file->getRealPath(), $mime);
        $extension = ['image/png' => 'png', 'image/jpeg' => 'jpg'][$mime] ?? 'webp';

        try {
            // Named after its content: /media is cached for a year.
            $name = 'box-'.substr((string) hash_file('sha256', $clean), 0, 12).'.'.$extension;

            return $product->addMedia($clean)
                ->usingFileName($name)
                ->usingName(self::GALLERY)
                ->withCustomProperties(['alt' => $alt])
                ->toMediaCollection(self::GALLERY);
        } finally {
            if (is_file($clean)) {
                unlink($clean);
            }
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    public static function all(Product $product): array
    {
        return array_values($product->getMedia(self::GALLERY)->map(fn (Media $media) => self::describe($media))->all());
    }

    /**
     * @return array<string, mixed>
     */
    public static function describe(Media $media): array
    {
        $variants = [];

        foreach (self::SIZES as $name => [$width, $height]) {
            $variants[] = ['url' => $media->getUrl($name), 'width' => $width, 'height' => $height];
        }

        return ['id' => $media->getKey(), ...$variants[0], 'alt' => $media->getCustomProperty('alt'), 'variants' => $variants];
    }
}
