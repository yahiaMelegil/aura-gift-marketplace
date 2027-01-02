<?php

namespace App\Jobs;

use App\Enums\NotificationStatus;
use App\Models\OrderNotification;
use App\Notifier\MessageBuilder;
use App\Notifier\NotifierFailure;
use App\Notifier\Notifiers;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Sends one notification row. The job carries the row's id only, so the queue tables hold nothing of a customer's.
 * It never lets an exception out: the worker would log it and keep it in failed_jobs.
 */
final class SendOrderNotification implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public int $timeout = 60;

    public function __construct(public readonly int $notificationId) {}

    public function handle(): void
    {
        // The scheduled retry and this job must not send the same row at once.
        Cache::lock("order-notification:{$this->notificationId}", 90)->get(fn () => $this->deliver());
    }

    private function deliver(): void
    {
        $notification = OrderNotification::query()->find($this->notificationId);

        if ($notification?->status !== NotificationStatus::Pending) {
            return;
        }

        $notification->increment('attempts');

        try {
            $notifier = Notifiers::current();
            $notification->update(['channel' => $notifier->channel()]);
            $message = MessageBuilder::for($notification->order()->firstOrFail(), config('order_notifications.detail'));
            $notifier->send($message, $notification->parts_sent, function (int $sent, ?string $id) use ($notification): void {
                $notification->update(['parts_sent' => $sent, ...($id === null ? [] : ['provider_message_id' => $id])]);
            });
        } catch (NotifierFailure $failure) {
            $this->failedTry($notification, $failure->reason, $failure->permanent, $failure->retryAfter);

            return;
        } catch (Throwable $e) {
            // Only the kind of error: a message could quote what was being sent, or where to.
            Log::error('Order notification failed', ['notification' => $notification->id, 'exception' => $e::class]);
            $this->failedTry($notification, 'unexpected', false, null);

            return;
        }

        $notification->update(['status' => NotificationStatus::Sent, 'error' => null, 'sent_at' => now(), 'next_attempt_at' => null]);
    }

    private function failedTry(OrderNotification $notification, string $reason, bool $permanent, ?int $retryAfter): void
    {
        Log::warning('Order notification not sent', ['notification' => $notification->id, 'reason' => $reason]);

        if ($permanent || $notification->attempts >= config('order_notifications.tries')) {
            $notification->update(['status' => NotificationStatus::Failed, 'error' => $reason, 'next_attempt_at' => null]);

            return;
        }

        $backoff = config('order_notifications.backoff');
        $wait = max($retryAfter ?? 0, $backoff[min($notification->attempts, count($backoff)) - 1]);
        $notification->update(['error' => $reason, 'next_attempt_at' => now()->addSeconds($wait)]);
        $this->release($wait);
    }
}
