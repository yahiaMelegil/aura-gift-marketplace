<?php

namespace App\Models\Concerns;

use App\Services\BuilderImages;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;
use Spatie\Translatable\HasTranslations;

/** What packagings, box items and card styles share: two languages, soft deletes and one picture per collection. */
trait IsBuilderOption
{
    use HasTranslations, InteractsWithMedia, SoftDeletes;

    /** @return array{ar: string, en: string} */
    public function texts(string $field): array
    {
        $texts = $this->getTranslations($field);

        return ['ar' => $texts['ar'] ?? '', 'en' => $texts['en'] ?? ''];
    }

    public function registerMediaCollections(): void
    {
        foreach (array_keys(BuilderImages::collections(static::class)) as $collection) {
            $this->addMediaCollection($collection)->singleFile();
        }
    }

    /** WebP copies in the sizes the builder draws, made at once: the original is never served. */
    public function registerMediaConversions(?Media $media = null): void
    {
        foreach (BuilderImages::collections(static::class) as $collection => $sizes) {
            foreach ($sizes as [$width, $height]) {
                // The conversion's own methods first: the picture ones below are forwarded, which hides its type.
                $this->addMediaConversion(BuilderImages::conversion($width))
                    ->performOnCollections($collection)
                    ->nonOptimized()
                    ->nonQueued()
                    ->fit(Fit::Crop, $width, $height)
                    ->format('webp')
                    ->quality(85);
            }
        }
    }
}
