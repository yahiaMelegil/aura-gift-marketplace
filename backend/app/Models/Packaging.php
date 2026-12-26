<?php

namespace App\Models;

use App\Models\Concerns\IsBuilderOption;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * A box or pouch the pieces go into.
 *
 * @property int $id
 * @property string $slug
 * @property string $name The name in the current language; use texts('name') for both.
 * @property int $price_agorot
 * @property string $description
 * @property int $capacity In slots.
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Packaging extends Model implements HasMedia
{
    use IsBuilderOption;

    /** @var list<string> */
    public array $translatable = ['name', 'description'];

    protected $fillable = ['slug', 'name', 'description', 'capacity', 'price_agorot', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['price_agorot' => 'integer', 'capacity' => 'integer', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }
}
