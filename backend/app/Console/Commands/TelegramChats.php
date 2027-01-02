<?php

namespace App\Console\Commands;

use App\Notifier\NotifierFailure;
use App\Notifier\Notifiers;
use Illuminate\Console\Command;

/** Finds TELEGRAM_CHAT_ID with the token from the environment, so it is never typed into a browser or a shell. */
class TelegramChats extends Command
{
    protected $signature = 'notify:telegram-chats';

    protected $description = 'List the chats that wrote to the Telegram bot lately';

    public function handle(): int
    {
        try {
            $chats = Notifiers::telegram()->chats();
        } catch (NotifierFailure $failure) {
            $this->error("Telegram did not answer: {$failure->reason}");

            return self::FAILURE;
        }

        if ($chats === []) {
            $this->warn('No messages. Send one to the bot from your account, then run this again.');

            return self::SUCCESS;
        }

        foreach ($chats as $id => $chat) {
            $this->line("{$id}  {$chat['type']}  {$chat['name']}");
        }

        return self::SUCCESS;
    }
}
