<?php

namespace App\Models;

use App\Models\Concerns\HasContentImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Spatie\MediaLibrary\HasMedia;

/**
 * One gift scene of the home hero. There are exactly three: content is edited, the count is not.
 *
 * @property int $id
 * @property string $slug
 * @property array{ar: string, en: string} $label
 * @property array{ar: string, en: string} $message
 * @property array{ar: string, en: string} $alt
 * @property int|null $occasion_id
 * @property float $card_x
 * @property float $card_y
 * @property float $card_rotate
 * @property string $tint_color
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property Occasion|null $occasion
 */
class HeroScene extends Model implements HasMedia
{
    use HasContentImages;

    protected $fillable = ['slug', 'label', 'message', 'alt', 'occasion_id', 'card_x', 'card_y', 'card_rotate', 'tint_color', 'sort_order'];

    protected function casts(): array
    {
        return ['label' => 'array', 'message' => 'array', 'alt' => 'array', 'occasion_id' => 'integer', 'card_x' => 'float', 'card_y' => 'float', 'card_rotate' => 'float', 'sort_order' => 'integer'];
    }

    /** @return BelongsTo<Occasion, $this> */
    public function occasion(): BelongsTo
    {
        return $this->belongsTo(Occasion::class);
    }

    public function imageSizes(): array
    {
        return ['art' => [[1672, 941], [720, 405]], 'icon' => [[96, 96]]];
    }
}
