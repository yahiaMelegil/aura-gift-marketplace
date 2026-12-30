<?php

return [
    // The year of an order number, the delivery date and the panel's date filters follow the shop's calendar.
    // Times are stored in UTC.
    'timezone' => 'Asia/Hebron',

    // Per address, in ten minutes: every attempt, and the orders that were actually made.
    'attempts_per_ten_minutes' => 10,
    'placed_per_ten_minutes' => 5,

    'delivery_date_days_ahead' => 90,
];
