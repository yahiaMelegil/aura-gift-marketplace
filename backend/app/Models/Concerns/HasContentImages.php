<?php

namespace App\Models\Concerns;

use App\Services\ContentImages;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/** One picture per collection, served only as WebP copies. The model says which collections and sizes. */
trait HasContentImages
{
    use InteractsWithMedia;

    /**
     * A section's sizes depend on its key, so conversions are registered from the record itself. A declared
     * property: the media library reads it from an empty instance, and Eloquent would take it for a column.
     */
    public bool $registerMediaConversionsUsingModelInstance = true;

    /** @return array<string, list<array{int, int}>> Collection => sizes, the main one first. */
    abstract public function imageSizes(): array;

    public function cropsImages(): bool
    {
        return true;
    }

    public function registerMediaCollections(): void
    {
        foreach (array_keys($this->imageSizes()) as $collection) {
            $this->addMediaCollection($collection)->singleFile();
        }
    }

    public function registerMediaConversions(?Media $media = null): void
    {
        foreach ($this->imageSizes() as $collection => $sizes) {
            foreach ($sizes as [$width, $height]) {
                // The conversion's own methods first: the picture ones below are forwarded, which hides its type.
                $this->addMediaConversion(ContentImages::conversion($width))
                    ->performOnCollections($collection)
                    ->nonOptimized()
                    ->nonQueued()
                    ->fit($this->cropsImages() ? Fit::Crop : Fit::Max, $width, $height)
                    ->format('webp')
                    ->quality(85);
            }
        }
    }
}
