<?php

namespace App\Enums;

/** The identity pictures: what each must be at least, and the width of the WebP copy that is served. */
enum BrandImage: string
{
    case Logo = 'logo';
    case MarkLight = 'mark_light';
    case MarkDark = 'mark_dark';

    public function minWidth(): int
    {
        return $this === self::Logo ? 480 : 256;
    }

    public function minHeight(): int
    {
        return $this === self::Logo ? 96 : 256;
    }

    public function width(): int
    {
        return $this === self::Logo ? 480 : 256;
    }

    public function conversion(): string
    {
        return 'w'.$this->width();
    }
}
