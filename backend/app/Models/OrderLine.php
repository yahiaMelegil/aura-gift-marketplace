<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $type
 * @property array{ar: string, en: string} $name
 * @property int $unit_price_agorot
 * @property int $qty
 * @property int $line_total_agorot
 * @property string|null $thumbnail_path
 * @property array<string, mixed> $snapshot
 * @property string|null $card_to
 * @property string|null $card_from
 * @property string|null $card_message
 */
class OrderLine extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    /** @return HasMany<OrderLineItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderLineItem::class)->orderBy('id');
    }

    protected function casts(): array
    {
        return ['name' => 'array', 'snapshot' => 'array', 'unit_price_agorot' => 'integer', 'qty' => 'integer', 'line_total_agorot' => 'integer'];
    }
}
