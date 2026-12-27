<?php

namespace App\Content;

use App\Enums\PageKey;

/** Every section the frontend draws. The panel edits them; it never adds or removes one. */
final class SectionRegistry
{
    public static function for(PageKey $page, string $key): SectionRules
    {
        return match ($page->value.'.'.$key) {
            // The two captions beside the gift: each has its own picture and curve, so their places are fixed.
            'home.hero' => new SectionRules(['title', 'body'], ['text'], 2, 2, reorderable: false, itemImages: [[640, 640]], cropsItemImages: false),
            'home.marquee' => new SectionRules(itemFields: ['text'], minItems: 1, maxItems: 8),
            'home.steps' => new SectionRules(['eyebrow', 'title'], ['title', 'text'], 3, 3),
            'home.featured' => new SectionRules(['eyebrow', 'title', 'cta_label']),
            'home.notes', 'home.brand' => new SectionRules(['eyebrow', 'title', 'body', 'cta_label']),
            'home.atelier' => new SectionRules(['eyebrow', 'title', 'body', 'cta_label'], images: ['image' => [[1024, 1024]]]),
            'home.occasions' => new SectionRules(['title', 'body']),
            'about.story' => new SectionRules(itemFields: ['text'], minItems: 1, maxItems: 6, images: ['image' => [[1440, 810], [720, 405]]]),
            'about.values' => new SectionRules(itemFields: ['title', 'text'], minItems: 3, maxItems: 3, reorderable: false, itemImages: [[720, 240], [480, 160]]),
            'catalog.hero' => new SectionRules(images: ['image' => [[1440, 720]], 'image_mobile' => [[760, 398]]]),
            'contact.intro' => new SectionRules(images: ['image' => [[1120, 1120], [560, 560]]]),
            default => new SectionRules,
        };
    }
}
