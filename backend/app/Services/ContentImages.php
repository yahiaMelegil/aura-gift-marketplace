<?php

namespace App\Services;

use App\Models\HeroScene;
use App\Models\Page;
use App\Models\Section;
use App\Models\SectionItem;
use Illuminate\Http\UploadedFile;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/** The pictures of pages, sections and hero scenes, described the way the contract's `Image` does. */
final class ContentImages
{
    public static function conversion(int $width): string
    {
        return 'w'.$width;
    }

    /**
     * Replaces the picture of the collection.
     *
     * @param  array{ar: string, en: string}|null  $alt
     */
    public static function store(HeroScene|Page|Section|SectionItem $record, string $collection, UploadedFile $file, ?array $alt): Media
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
    public static function first(HeroScene|Page|Section|SectionItem $record, string $collection): ?array
    {
        $media = $record->getFirstMedia($collection);

        return $media ? self::describe($record, $media) : null;
    }

    /**
     * @return array<string, mixed>
     */
    public static function describe(HeroScene|Page|Section|SectionItem $record, Media $media): array
    {
        $variants = [];

        foreach ($record->imageSizes()[$media->collection_name] as [$width, $height]) {
            $conversion = self::conversion($width);

            // A picture that was not cropped has its own proportions.
            if (! $record->cropsImages()) {
                [$width, $height] = getimagesize($media->getPath($conversion)) ?: [$width, $height];
            }

            $variants[] = ['url' => $media->getUrl($conversion), 'width' => $width, 'height' => $height];
        }

        return ['id' => $media->getKey(), ...$variants[0], 'alt' => $media->getCustomProperty('alt'), 'variants' => $variants];
    }

    /**
     * Every collection the record has, as the panel reads them.
     *
     * @return array<string, list<array<string, mixed>>>
     */
    public static function all(HeroScene|Page|Section|SectionItem $record): array
    {
        $media = [];

        foreach (array_keys($record->imageSizes()) as $collection) {
            $image = self::first($record, $collection);
            $media[$collection] = $image ? [$image] : [];
        }

        return $media;
    }
}
