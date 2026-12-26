<?php

namespace App\Models;

use App\Services\ProductImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;
use Spatie\Translatable\HasTranslations;

/**
 * A ready-made box.
 *
 * @property int $id
 * @property string $slug
 * @property string $name The name in the current language; use texts('name') for both.
 * @property string $description
 * @property int $price_agorot
 * @property array{ar: string, en: string}|null $badge
 * @property array{ar: string, en: string}|null $brand
 * @property list<array{ar: string, en: string}>|null $contents
 * @property bool $is_available
 * @property int|null $featured_position
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Product extends Model implements HasMedia
{
    use HasTranslations, InteractsWithMedia, SoftDeletes;

    /** @var list<string> */
    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'slug', 'name', 'description', 'price_agorot', 'badge', 'brand', 'contents',
        'is_available', 'featured_position', 'is_visible', 'sort_order',
    ];

    protected $attributes = ['is_available' => true, 'is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return [
            'price_agorot' => 'integer',
            'badge' => 'array',
            'brand' => 'array',
            'contents' => 'array',
            'is_available' => 'boolean',
            'featured_position' => 'integer',
            'is_visible' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /** @return BelongsToMany<Occasion, $this> */
    public function occasions(): BelongsToMany
    {
        return $this->belongsToMany(Occasion::class)->orderBy('occasions.sort_order')->orderBy('occasions.id');
    }

    /** @return array{ar: string, en: string} */
    public function texts(string $field): array
    {
        $texts = $this->getTranslations($field);

        return ['ar' => $texts['ar'] ?? '', 'en' => $texts['en'] ?? ''];
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection(ProductImages::GALLERY);
    }

    /**
     * WebP copies in the sizes the site draws, made at once: the original is never served.
     */
    public function registerMediaConversions(?Media $media = null): void
    {
        foreach (ProductImages::SIZES as $name => [$width, $height]) {
            // The conversion's own methods first: the picture ones below are forwarded, which hides its type.
            $this->addMediaConversion($name)
                ->performOnCollections(ProductImages::GALLERY)
                ->nonOptimized()
                ->nonQueued()
                ->fit(Fit::Crop, $width, $height)
                ->format('webp')
                ->quality(85);
        }
    }
}
