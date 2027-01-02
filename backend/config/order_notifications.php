<?php

// Telling the owner about a new order (docs/backend-design.md, "الإشعار").
return [
    // log or telegram. Unset: log outside production; in production the notification fails as "not configured".
    'driver' => env('ORDER_NOTIFIER') ?: null,

    // brief (no personal data) or full. full is not to be switched on before the owner has reviewed it: it sends
    // customers' names, phones, addresses and card texts to a third party's servers.
    'detail' => env('ORDER_NOTIFIER_DETAIL') === 'full' ? 'full' : 'brief',

    // Where the panel is: the message links to the order there.
    'panel_url' => env('FRONTEND_URL'),

    // The token is a secret: it lives in the environment only, and no log or database row may hold it.
    'telegram' => [
        'token' => env('TELEGRAM_BOT_TOKEN'),
        'chat_id' => env('TELEGRAM_CHAT_ID'),
    ],

    'tries' => 5,
    // Seconds before the second, third, fourth and fifth try.
    'backoff' => [30, 120, 600, 1800],
    // A pending notification this long past its time is queued again.
    'stale_minutes' => 5,
    'resends_per_ten_minutes' => 5,
];
