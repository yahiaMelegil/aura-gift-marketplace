<?php

namespace App\Http\Controllers;

use App\Enums\MenuLocation;
use App\Models\MenuLink;
use App\Services\BrandImages;
use App\Services\ContentVersion;
use App\Services\SiteSettings;
use Illuminate\Http\JsonResponse;

/** Public content: the identity, the settings and the menus. Both languages in every response. */
class SiteController extends Controller
{
    public function site(): JsonResponse
    {
        $names = SiteSettings::only(['platform_name', 'footer_lead']);
        $links = MenuLink::query()->where('is_visible', true)->orderBy('sort_order')->orderBy('id')->get();
        $menu = fn (MenuLocation $location) => $links->where('location', $location)
            ->map(fn (MenuLink $link) => ['route_key' => $link->route_key->value, 'label' => $link->labels()])
            ->values();

        return new JsonResponse(['data' => [
            'platform_name' => $names['platform_name'],
            'footer_lead' => $names['footer_lead'],
            'settings' => SiteSettings::only(SiteSettings::CONTACT),
            ...BrandImages::all(),
            'menus' => ['header' => $menu(MenuLocation::Header), 'footer' => $menu(MenuLocation::Footer)],
            // Filled when pages become editable (stage 7).
            'page_titles' => (object) [],
            'content_version' => ContentVersion::current(),
        ]]);
    }

    public function settings(): JsonResponse
    {
        return new JsonResponse(['data' => SiteSettings::only(SiteSettings::CONTACT)]);
    }
}
