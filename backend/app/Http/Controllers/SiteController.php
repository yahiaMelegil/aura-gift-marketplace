<?php

namespace App\Http\Controllers;

use App\Enums\MenuLocation;
use App\Enums\PageKey;
use App\Models\MenuLink;
use App\Models\Page;
use App\Services\BrandImages;
use App\Services\ContentVersion;
use App\Services\PublicContent;
use App\Services\SiteSettings;
use Illuminate\Http\JsonResponse;

/** Public content: the identity, the settings and the menus. Both languages in every response. */
class SiteController extends Controller
{
    public function site(): JsonResponse
    {
        $names = SiteSettings::only(['platform_name', 'footer_lead']);
        $links = MenuLink::query()->where('is_visible', true)->orderBy('sort_order')->orderBy('id')->get();
        // A hidden page leaves both menus.
        $hidden = Page::hiddenKeys();
        $links = $links->reject(fn (MenuLink $link) => in_array(PageKey::ofRoute($link->route_key)->value, $hidden, true));
        $titles = Page::query()->where('is_visible', true)->orderBy('id')->get()
            ->mapWithKeys(fn (Page $page) => [$page->key->value => $page->seo_title ?? $page->title]);
        $menu = fn (MenuLocation $location) => $links->where('location', $location)
            ->map(fn (MenuLink $link) => ['route_key' => $link->route_key->value, 'label' => $link->labels()])
            ->values();

        return new JsonResponse(['data' => [
            'platform_name' => $names['platform_name'],
            'footer_lead' => $names['footer_lead'],
            'settings' => SiteSettings::only(SiteSettings::CONTACT),
            ...BrandImages::all(),
            'menus' => ['header' => $menu(MenuLocation::Header), 'footer' => $menu(MenuLocation::Footer)],
            // Only the shown pages: the frontend hides what leads to the others.
            'page_titles' => (object) $titles->all(),
            'hero_title' => PublicContent::heroTitle(),
            'content_version' => ContentVersion::current(),
        ]]);
    }

    public function settings(): JsonResponse
    {
        return new JsonResponse(['data' => SiteSettings::only(SiteSettings::CONTACT)]);
    }
}
