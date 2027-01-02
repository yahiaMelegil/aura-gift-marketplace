<?php

namespace App\Console\Commands;

use App\Enums\NotificationStatus;
use App\Jobs\SendOrderNotification;
use App\Models\OrderNotification;
use Illuminate\Console\Command;

/** Queues again what is still waiting well past its time: a lost job or a worker that was down. */
class RetryPendingNotifications extends Command
{
    protected $signature = 'notify:retry-pending';

    protected $description = 'Queue order notifications that are stuck in pending';

    public function handle(): int
    {
        $stale = OrderNotification::query()
            ->where('status', NotificationStatus::Pending)
            ->where('next_attempt_at', '<=', now()->subMinutes(config('order_notifications.stale_minutes')))
            ->orderBy('id')->limit(100)->get();

        foreach ($stale as $notification) {
            // Moved on first, so the next run does not queue it a second time while it waits.
            $notification->update(['next_attempt_at' => now()]);
            SendOrderNotification::dispatch($notification->id);
        }

        $this->info("Queued: {$stale->count()}");

        return self::SUCCESS;
    }
}
