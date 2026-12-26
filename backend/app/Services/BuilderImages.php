<?php

namespace App\Services;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Http\UploadedFile;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * The pictures of the builder options, described the way the contract's `Image` does.
 */
final class BuilderImages
{
    /**
     * The collections of each model and their sizes. The first size is the picture's main address and the smallest
     * upload that is accepted.
     *
     * @var array<class-string, array<string, list<array{int, int}>>>
     */
    private const COLLECTIONS = [
        Packaging::class => ['image' => [[768, 512], [360, 240]]],
        BoxItem::class => ['image' => [[480, 384]]],
        CardStyle::class => ['paper' => [[320, 320]], 'preview' => [[640, 640]]],
    ];

    /**
     * @param  class-string  $model
     * @return array<string, list<array{int, int}>>
     */
    public static function collections(string $model): array
    {
        return self::COLLECTIONS[$model] ?? [];
    }

    public static function conversion(int $width): string
    {
        return 'w'.$width;
    }

    /**
     * Replaces the picture of the collection.
     *
     * @param  array{ar: string, en: string}|null  $alt
     */
    public static function store(Packaging|BoxItem|CardStyle $record, string $collection, UploadedFile $file, ?array $alt): Media
    {
        $mime = (string) $file->getMimeType();
        $clean = ImageSanitizer::reencode($file->getRealPath(), $mime);
        $extension = ['image/png' => 'png', 'image/jpeg' => 'jpg'][$mime] ?? 'webp';

        try {
            // Named after its content: /media is cached for a year.
            $name = $collection.'-'.substr((string) hash_file('sha256', $clean), 0, 12).'.'.$extension;

            return $record->addMedia($clean)
                ->usingFileName($name)
                ->usingName($collection)
                ->withCustomProperties(['alt' => $alt])
                ->toMediaCollection($collection);
        } finally {
            if (is_file($clean)) {
                unlink($clean);
            }
        }
    }

    /**
     * @return array<string, mixed>|null Null when none was uploaded.
     */
    public static function first(Packaging|BoxItem|CardStyle $record, string $collection): ?array
    {
        $media = $record->getFirstMedia($collection);

        return $media ? self::describe($record::class, $media) : null;
    }

    /**
     * @param  class-string  $model
     * @return array<string, mixed>
     */
    public static function describe(string $model, Media $media): array
    {
        $variants = [];

        foreach (self::collections($model)[$media->collection_name] as [$width, $height]) {
            $variants[] = ['url' => $media->getUrl(self::conversion($width)), 'width' => $width, 'height' => $height];
        }

        return ['id' => $media->getKey(), ...$variants[0], 'alt' => $media->getCustomProperty('alt'), 'variants' => $variants];
    }
}
