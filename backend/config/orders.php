<?php

return [
    // The year of an order number, the delivery date and the panel's date filters follow the shop's calendar.
    // Times are stored in UTC.
    'timezone' => 'Asia/Hebron',

    // All in ten minutes. Every request of an address, however bad:
    'requests_per_ten_minutes' => 60,
    // Of an address, only those whose form is right: a typing mistake costs the customer nothing.
    'attempts_per_ten_minutes' => 10,
    // Orders actually made, by one address and by one orderer's phone.
    'placed_per_ten_minutes' => 10,
    'placed_per_phone_per_ten_minutes' => 3,

    'delivery_date_days_ahead' => 90,
];
