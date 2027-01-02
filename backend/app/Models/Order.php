<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $number
 * @property string $request_hash
 * @property OrderStatus $status
 * @property string $customer_name
 * @property string $phone
 * @property string $recipient_name
 * @property string $recipient_phone
 * @property Carbon|null $preferred_delivery_date
 * @property array{ar: string, en: string} $area_name
 * @property string $address
 * @property string|null $notes
 * @property string $lang
 * @property int $subtotal_agorot
 * @property int $delivery_fee_agorot
 * @property int $total_agorot
 * @property string $payment_method
 * @property Carbon $created_at
 * @property-read OrderNotification|null $latestNotification
 */
class Order extends Model
{
    protected $guarded = [];

    /** @return HasMany<OrderLine, $this> */
    public function lines(): HasMany
    {
        return $this->hasMany(OrderLine::class)->orderBy('id');
    }

    /** @return HasMany<OrderStatusEntry, $this> */
    public function history(): HasMany
    {
        return $this->hasMany(OrderStatusEntry::class)->orderBy('id');
    }

    /** @return HasMany<OrderNotification, $this> */
    public function notifications(): HasMany
    {
        return $this->hasMany(OrderNotification::class)->orderBy('id');
    }

    /** @return HasOne<OrderNotification, $this> */
    public function latestNotification(): HasOne
    {
        return $this->hasOne(OrderNotification::class)->latestOfMany();
    }

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class, 'area_name' => 'array', 'preferred_delivery_date' => 'date',
            'subtotal_agorot' => 'integer', 'delivery_fee_agorot' => 'integer', 'total_agorot' => 'integer',
        ];
    }
}
