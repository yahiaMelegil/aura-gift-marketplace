<?php

namespace App\Models;

use App\Enums\NotificationStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $order_id
 * @property string|null $channel
 * @property NotificationStatus $status
 * @property int $attempts
 * @property int $parts_sent
 * @property string|null $error
 * @property string|null $provider_message_id
 * @property Carbon|null $next_attempt_at
 * @property Carbon|null $sent_at
 * @property Carbon $created_at
 */
class OrderNotification extends Model
{
    protected $guarded = [];

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** A waiting row for the order. Write it with the order, queue it after the commit. */
    public static function waiting(Order $order): self
    {
        return self::create(['order_id' => $order->id, 'status' => NotificationStatus::Pending, 'next_attempt_at' => now()]);
    }

    protected function casts(): array
    {
        return [
            'status' => NotificationStatus::class, 'attempts' => 'integer', 'parts_sent' => 'integer',
            'next_attempt_at' => 'datetime', 'sent_at' => 'datetime',
        ];
    }
}
