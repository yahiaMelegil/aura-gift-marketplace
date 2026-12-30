<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A change of status, or a note when the two statuses are the same. Written once, never edited.
 *
 * @property string|null $from_status
 * @property string $to_status
 * @property string|null $note
 * @property Carbon $created_at
 * @property User|null $user
 */
class OrderStatusEntry extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'order_status_history';

    protected $guarded = [];

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
