<?php

namespace App\Enums;

/** The pages of the site. Their paths and layouts stay in the frontend code. */
enum PageKey: string
{
    case Home = 'home';
    case Catalog = 'catalog';
    case Builder = 'builder';
    case About = 'about';
    case Contact = 'contact';
    case Privacy = 'privacy';
    case Terms = 'terms';
    case Returns = 'returns';

    /** The site does not work without the home page, the boxes and the builder. */
    public function canHide(): bool
    {
        return ! in_array($this, [self::Home, self::Catalog, self::Builder], true);
    }

    public static function ofRoute(RouteKey $route): self
    {
        return match ($route) {
            RouteKey::GiftBoxes => self::Catalog,
            RouteKey::BuildYourBox => self::Builder,
            default => self::from($route->value),
        };
    }
}
