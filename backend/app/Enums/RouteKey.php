<?php

namespace App\Enums;

/** The pages a menu link can point to. The paths stay in the frontend code. */
enum RouteKey: string
{
    case Home = 'home';
    case GiftBoxes = 'gift-boxes';
    case BuildYourBox = 'build-your-box';
    case About = 'about';
    case Contact = 'contact';
    case Privacy = 'privacy';
    case Terms = 'terms';
    case Returns = 'returns';
}
