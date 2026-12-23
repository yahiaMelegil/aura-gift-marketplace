<?php

/*
 * Cross-origin access for the API. The lists come from the environment (comma separated), never from code,
 * so a new frontend address is a settings change. An empty list allows nobody.
 */
$list = fn (string $name): array => array_values(array_filter(array_map('trim', explode(',', (string) env($name, '')))));

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => $list('CORS_ALLOWED_ORIGINS'),

    // Regular expressions with delimiters, for preview addresses that change (for example
    // #^https://aura-[a-z0-9]{9}-my-team\.vercel\.app$#). The list is split on commas, so a pattern cannot contain one.
    'allowed_origins_patterns' => $list('CORS_ALLOWED_ORIGIN_PATTERNS'),

    'allowed_headers' => ['Authorization', 'Content-Type', 'Accept', 'Accept-Language', 'Idempotency-Key', 'X-Requested-With'],

    // Retry-After: the sign-in screen says how long to wait after a 429.
    'exposed_headers' => ['ETag', 'Retry-After'],

    'max_age' => 600,

    // Bearer tokens only: no cookies cross the origin.
    'supports_credentials' => false,

];
