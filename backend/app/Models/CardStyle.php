<?php

namespace App\Models;

use App\Models\Concerns\IsBuilderOption;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * The paper of the message card.
 *
 * @property int $id
 * @property string $slug
 * @property string $name The name in the current language; use texts('name') for both.
 * @property int $price_agorot
 * @property string $bg_color
 * @property string $ink_color
 * @property array{top: int|float, right: int|float, bottom: int|float, left: int|float} $text_area
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class CardStyle extends Model implements HasMedia
{
    use IsBuilderOption;

    /** @var list<string> */
    public array $translatable = ['name'];

    protected $fillable = ['slug', 'name', 'bg_color', 'ink_color', 'text_area', 'price_agorot', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['price_agorot' => 'integer', 'text_area' => 'array', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }
}
