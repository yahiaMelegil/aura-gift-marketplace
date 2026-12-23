<?php

namespace App\Models;

use App\Enums\BrandImage;
use Illuminate\Database\Eloquent\Model;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * One setting: a key and its JSON value. The row `brand` carries the identity pictures.
 *
 * @property int $id
 * @property string $key
 * @property mixed $value
 * @property bool $is_public
 */
class Setting extends Model implements HasMedia
{
    use InteractsWithMedia;

    protected $fillable = ['key', 'value', 'is_public'];

    protected function casts(): array
    {
        return ['value' => 'json', 'is_public' => 'boolean'];
    }

    public static function brand(): self
    {
        return self::query()->firstOrCreate(['key' => 'brand']);
    }

    public function registerMediaCollections(): void
    {
        foreach (BrandImage::cases() as $image) {
            $this->addMediaCollection($image->value)->singleFile();
        }
    }

    /**
     * A WebP copy made at once (these are small): the original is never served.
     */
    public function registerMediaConversions(?Media $media = null): void
    {
        foreach (BrandImage::cases() as $image) {
            // The conversion's own methods first: the picture ones below are forwarded, which hides its type.
            $this->addMediaConversion($image->conversion())
                ->performOnCollections($image->value)
                ->nonOptimized()
                ->nonQueued()
                ->fit(Fit::Max, $image->width(), 4096)
                ->format('webp')
                ->quality(90);
        }
    }
}
