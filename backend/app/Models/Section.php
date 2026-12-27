<?php

namespace App\Models;

use App\Content\SectionRegistry;
use App\Content\SectionRules;
use App\Models\Concerns\HasContentImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * @property int $id
 * @property int $page_id
 * @property string $key
 * @property array{ar: string, en: string}|null $eyebrow
 * @property array{ar: string, en: string}|null $title
 * @property array{ar: string, en: string}|null $body
 * @property array{ar: string, en: string}|null $cta_label
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property Page $page
 */
class Section extends Model implements HasMedia
{
    use HasContentImages;

    protected $fillable = ['page_id', 'key', 'eyebrow', 'title', 'body', 'cta_label', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['page_id' => 'integer', 'eyebrow' => 'array', 'title' => 'array', 'body' => 'array', 'cta_label' => 'array', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }

    /** @return BelongsTo<Page, $this> */
    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }

    /** @return HasMany<SectionItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(SectionItem::class);
    }

    public function rules(): SectionRules
    {
        // The media library also asks an empty instance what it registers: it has no page.
        $page = $this->getAttribute('page');

        return $page instanceof Page ? SectionRegistry::for($page->key, $this->key) : new SectionRules;
    }

    public function imageSizes(): array
    {
        return $this->rules()->images;
    }
}
