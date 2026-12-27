<?php

namespace App\Models;

use App\Models\Concerns\HasContentImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * @property int $id
 * @property int $section_id
 * @property array{ar: string, en: string}|null $title
 * @property array{ar: string, en: string}|null $text
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property Section $section
 */
class SectionItem extends Model implements HasMedia
{
    use HasContentImages;

    protected $fillable = ['section_id', 'title', 'text', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['section_id' => 'integer', 'title' => 'array', 'text' => 'array', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }

    /** @return BelongsTo<Section, $this> */
    public function section(): BelongsTo
    {
        return $this->belongsTo(Section::class);
    }

    public function imageSizes(): array
    {
        $section = $this->getAttribute('section');
        $sizes = $section instanceof Section ? $section->rules()->itemImages : [];

        return $sizes === [] ? [] : ['image' => $sizes];
    }

    public function cropsImages(): bool
    {
        $section = $this->getAttribute('section');

        return ! $section instanceof Section || $section->rules()->cropsItemImages;
    }
}
