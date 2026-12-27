<?php

namespace App\Services;

use App\Enums\PageKey;
use App\Models\Page;
use App\Models\Section;
use App\Models\SectionItem;
use Illuminate\Database\Eloquent\Relations\Relation;

/** The shown sections of a page, the way the contract's `Section` reads them. */
final class PublicContent
{
    /**
     * @return list<array<string, mixed>>
     */
    public static function sections(Page $page): array
    {
        $sections = $page->sections()
            ->where('is_visible', true)
            ->with(['media', 'items' => fn (Relation $items) => $items->where('is_visible', true)->orderBy('sort_order')->orderBy('id'), 'items.media'])
            ->orderBy('sort_order')->orderBy('id')
            ->get();

        return array_values($sections->map(fn (Section $section) => self::section($page, $section))->all());
    }

    /**
     * The home hero's heading, which the footer repeats. Null when the section is hidden or the text emptied:
     * the frontend then uses its own.
     *
     * @return array{ar: string, en: string}|null
     */
    public static function heroTitle(): ?array
    {
        return Section::query()->where('key', 'hero')->where('is_visible', true)
            ->whereRelation('page', 'key', PageKey::Home->value)->first()?->title;
    }

    /**
     * @return array<string, mixed>
     */
    private static function section(Page $page, Section $section): array
    {
        $section->setRelation('page', $page);
        $sizes = $section->imageSizes();
        $image = isset($sizes['image']) ? ContentImages::first($section, 'image') : null;

        return [
            'key' => $section->key,
            'eyebrow' => $section->eyebrow,
            'title' => $section->title,
            'body' => $section->body,
            'cta_label' => $section->cta_label,
            'images' => $image ? [$image] : [],
            // Without a phone picture of its own, the phone gets the main one.
            'mobile_image' => isset($sizes['image_mobile']) ? (ContentImages::first($section, 'image_mobile') ?? $image) : null,
            'items' => array_values($section->items->map(function (SectionItem $item) use ($section): array {
                $item->setRelation('section', $section);

                return ['title' => $item->title, 'text' => $item->text, 'image' => ContentImages::first($item, 'image')];
            })->all()),
        ];
    }
}
