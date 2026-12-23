<?php

namespace Database\Seeders;

use App\Enums\MenuLocation;
use App\Enums\RouteKey;
use App\Models\MenuLink;
use App\Models\Setting;
use Illuminate\Database\Seeder;

/**
 * The content the site shows today, so it looks the same once it reads from the API.
 * It only adds what is missing: an edited value is never overwritten.
 */
class ContentSeeder extends Seeder
{
    /** @var array<string, array{ar: string, en: string}> */
    private const LABELS = [
        'home' => ['ar' => 'الرئيسية', 'en' => 'Home'],
        'gift-boxes' => ['ar' => 'صناديق الهدايا', 'en' => 'Gift Boxes'],
        'build-your-box' => ['ar' => 'صمّم صندوقك', 'en' => 'Build a Box'],
        'about' => ['ar' => 'عن أورا', 'en' => 'About'],
        'contact' => ['ar' => 'تواصل معنا', 'en' => 'Contact'],
    ];

    public function run(): void
    {
        foreach (self::settings() as $key => [$value, $public]) {
            Setting::query()->firstOrCreate(['key' => $key], ['value' => $value, 'is_public' => $public]);
        }

        if (MenuLink::query()->exists()) {
            return;
        }

        $menus = [
            MenuLocation::Header->value => [RouteKey::Home, RouteKey::GiftBoxes, RouteKey::BuildYourBox, RouteKey::About, RouteKey::Contact],
            MenuLocation::Footer->value => [RouteKey::GiftBoxes, RouteKey::BuildYourBox, RouteKey::About, RouteKey::Contact],
        ];

        foreach ($menus as $location => $routes) {
            foreach ($routes as $index => $route) {
                MenuLink::query()->create([
                    'location' => $location,
                    'route_key' => $route,
                    'label' => self::LABELS[$route->value],
                    'sort_order' => $index + 1,
                ]);
            }
        }
    }

    /**
     * key => [value, public]. `brand` holds the logo and monogram pictures: none yet, the frontend uses its own.
     *
     * @return array<string, array{mixed, bool}>
     */
    private static function settings(): array
    {
        return [
            'platform_name' => [['ar' => 'أورا', 'en' => 'AURA'], true],
            'footer_lead' => [['ar' => 'صناديق هدايا تُصمَّم بعناية وتصل جاهزة للإهداء.', 'en' => 'Gift boxes designed with care and ready to give.'], true],
            'phone' => ['', true],
            'email' => ['', true],
            'instagram' => ['', true],
            'whatsapp' => ['', true],
            'free_delivery_threshold_agorot' => [50000, true],
            'default_delivery_fee_agorot' => [2500, false],
            'order_notification_phone' => ['', false],
            'brand' => [null, false],
            'content_version' => [1, true],
        ];
    }
}
