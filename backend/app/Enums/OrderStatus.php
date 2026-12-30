<?php

namespace App\Enums;

/** One step forward at a time; cancelled from anywhere before delivery. */
enum OrderStatus: string
{
    case New = 'new';
    case Confirmed = 'confirmed';
    case Preparing = 'preparing';
    case OutForDelivery = 'out_for_delivery';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    public function next(): ?self
    {
        return match ($this) {
            self::New => self::Confirmed,
            self::Confirmed => self::Preparing,
            self::Preparing => self::OutForDelivery,
            self::OutForDelivery => self::Delivered,
            default => null,
        };
    }

    public function previous(): ?self
    {
        return match ($this) {
            self::Confirmed => self::New,
            self::Preparing => self::Confirmed,
            self::OutForDelivery => self::Preparing,
            self::Delivered => self::OutForDelivery,
            default => null,
        };
    }
}
