<?php

namespace App\Console\Commands;

use App\Notifier\NotifierFailure;
use App\Notifier\Notifiers;
use App\Notifier\OrderMessage;
use Illuminate\Console\Command;

class TestNotification extends Command
{
    protected $signature = 'notify:test';

    protected $description = 'Send a test message with the configured notifier (no order, no customer data)';

    public function handle(): int
    {
        try {
            $notifier = Notifiers::current();
            $notifier->send(new OrderMessage('TEST', 0, null, 'رسالة تجربة من AURA'), 0, fn () => null);
        } catch (NotifierFailure $failure) {
            $this->error("Not sent: {$failure->reason}");

            return self::FAILURE;
        }

        $this->info("Sent with: {$notifier->channel()}");

        return self::SUCCESS;
    }
}
