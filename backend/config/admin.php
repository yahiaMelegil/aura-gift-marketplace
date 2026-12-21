<?php

return [

    // The name of the Sanctum tokens issued at sign-in.
    'token_name' => 'admin',

    // Minutes without a request after which a token stops working (and is deleted). The 8 hour limit is
    // sanctum.expiration.
    'idle_timeout_minutes' => (int) env('ADMIN_IDLE_TIMEOUT_MINUTES', 60),

    // Sign-in attempts per minute for one email from one address.
    'login_attempts_per_minute' => 5,

    'password_min_length' => 12,

];
