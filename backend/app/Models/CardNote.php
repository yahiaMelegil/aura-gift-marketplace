<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A short note shown on the home page's gift cards.
 *
 * @property int $id
 * @property int $occasion_id
 * @property array{ar: string, en: string} $recipient
 * @property array{ar: string, en: string} $body
 * @property array{ar: string, en: string} $sender
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property Occasion|null $occasion
 */
class CardNote extends Model
{
    protected $fillable = ['occasion_id', 'recipient', 'body', 'sender', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['occasion_id' => 'integer', 'recipient' => 'array', 'body' => 'array', 'sender' => 'array', 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }

    /** @return BelongsTo<Occasion, $this> */
    public function occasion(): BelongsTo
    {
        return $this->belongsTo(Occasion::class);
    }
}
