<?php

namespace App\Models;

use App\Models\Concerns\IsBuilderOption;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * One piece that can be put in a box.
 *
 * @property int $id
 * @property string $slug
 * @property string $name The name in the current language; use texts('name') for both.
 * @property int $price_agorot
 * @property array{ar: string, en: string}|null $kind
 * @property int $slots How much of the box's capacity one piece takes.
 * @property bool $is_available
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class BoxItem extends Model implements HasMedia
{
    use IsBuilderOption;

    /** @var list<string> */
    public array $translatable = ['name'];

    protected $fillable = ['slug', 'name', 'kind', 'slots', 'is_available', 'price_agorot', 'is_visible', 'sort_order'];

    protected $attributes = ['slots' => 1, 'is_available' => true, 'is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['price_agorot' => 'integer', 'kind' => 'array', 'slots' => 'integer', 'is_available' => 'boolean', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }
}
