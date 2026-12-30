<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property array{ar: string, en: string} $name
 * @property int $unit_price_agorot
 * @property int $slots
 * @property int $qty
 * @property string|null $thumbnail_path
 */
class OrderLineItem extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['name' => 'array', 'unit_price_agorot' => 'integer', 'slots' => 'integer', 'qty' => 'integer'];
    }
}
