<?php

namespace App\Models;

use App\Enums\PageKey;
use App\Models\Concerns\HasContentImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * @property int $id
 * @property PageKey $key
 * @property array{ar: string, en: string} $title
 * @property array{ar: string, en: string}|null $lead
 * @property list<array{type: string, text: array{ar: string, en: string}}>|null $blocks
 * @property array{ar: string, en: string}|null $seo_title
 * @property array{ar: string, en: string}|null $seo_description
 * @property bool $is_visible
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Page extends Model implements HasMedia
{
    use HasContentImages, SoftDeletes;

    protected $fillable = ['key', 'title', 'lead', 'blocks', 'seo_title', 'seo_description', 'is_visible'];

    protected $attributes = ['is_visible' => true];

    protected function casts(): array
    {
        return ['key' => PageKey::class, 'title' => 'array', 'lead' => 'array', 'blocks' => 'array', 'seo_title' => 'array', 'seo_description' => 'array', 'is_visible' => 'boolean'];
    }

    /** @return HasMany<Section, $this> */
    public function sections(): HasMany
    {
        return $this->hasMany(Section::class);
    }

    /** @return list<string> The keys of the pages the site does not show. */
    public static function hiddenKeys(): array
    {
        return array_values(self::query()->where('is_visible', false)->toBase()->pluck('key')->all());
    }

    public function imageSizes(): array
    {
        return ['og' => [[1200, 630]]];
    }
}
