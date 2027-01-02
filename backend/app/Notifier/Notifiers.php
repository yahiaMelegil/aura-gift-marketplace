<?php

namespace App\Notifier;

/** The driver the environment names. */
final class Notifiers
{
    public static function current(): OrderNotifier
    {
        $driver = config('order_notifications.driver') ?? (app()->isProduction() ? null : 'log');

        return match ($driver) {
            'log' => new LogNotifier,
            'telegram' => self::telegram(),
            default => throw new NotifierFailure('not_configured', permanent: true),
        };
    }

    public static function telegram(): TelegramNotifier
    {
        $telegram = config('order_notifications.telegram');

        return new TelegramNotifier($telegram['token'] ?: null, $telegram['chat_id'] ?: null);
    }
}
