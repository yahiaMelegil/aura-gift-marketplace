<?php

namespace App\Http\Controllers;

use App\Enums\PageKey;
use App\Models\CardNote;
use App\Models\HeroScene;
use App\Models\Page;
use App\Services\ContentImages;
use App\Services\ContentVersion;
use App\Services\PublicContent;
use Illuminate\Http\JsonResponse;

/** The home page's content. Featured boxes and occasions come from /products and /occasions. */
class HomeController extends Controller
{
    public function home(): JsonResponse
    {
        $home = Page::query()->where('key', PageKey::Home->value)->firstOrFail();

        $scenes = HeroScene::query()->with(['media', 'occasion'])->orderBy('sort_order')->orderBy('id')->get();
        // In the order of the occasions, then of the notes. A hidden or deleted occasion shows none.
        $notes = CardNote::query()->select('card_notes.*')
            ->join('occasions', 'occasions.id', '=', 'card_notes.occasion_id')
            ->whereNull('occasions.deleted_at')->where('occasions.is_visible', true)->where('card_notes.is_visible', true)
            ->with('occasion')
            ->orderBy('occasions.sort_order')->orderBy('occasions.id')->orderBy('card_notes.sort_order')->orderBy('card_notes.id')
            ->get();

        return new JsonResponse(['data' => [
            'sections' => PublicContent::sections($home),
            'hero_scenes' => array_values($scenes->map(fn (HeroScene $scene) => [
                'slug' => $scene->slug,
                'label' => $scene->label,
                'message' => $scene->message,
                'alt' => $scene->alt,
                'occasion' => $scene->occasion?->is_visible ? $scene->occasion->slug : null,
                'card_x' => $scene->card_x,
                'card_y' => $scene->card_y,
                'card_rotate' => $scene->card_rotate,
                'tint_color' => $scene->tint_color,
                'art' => ContentImages::first($scene, 'art'),
                'icon' => ContentImages::first($scene, 'icon'),
            ])->all()),
            'card_notes' => array_values($notes->map(fn (CardNote $note) => [
                'occasion' => $note->occasion?->slug,
                'recipient' => $note->recipient,
                'body' => $note->body,
                'sender' => $note->sender,
            ])->all()),
            'content_version' => ContentVersion::current(),
        ]]);
    }

    public function page(string $key): JsonResponse
    {
        // A hidden page answers like one that does not exist.
        $page = Page::query()->where('key', $key)->where('is_visible', true)->firstOrFail();

        return new JsonResponse(['data' => [
            'key' => $page->key->value,
            'title' => $page->title,
            'lead' => $page->lead,
            'blocks' => $page->blocks ?? [],
            'seo_title' => $page->seo_title,
            'seo_description' => $page->seo_description,
            'sections' => PublicContent::sections($page),
        ]]);
    }
}
