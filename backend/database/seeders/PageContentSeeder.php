<?php

namespace Database\Seeders;

use App\Models\CardNote;
use App\Models\HeroScene;
use App\Models\Occasion;
use App\Models\Page;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

/**
 * The words the site shows today, read from database/data/pages.json (generated from the frontend).
 * It only adds what is missing: an edited value is never overwritten.
 */
class PageContentSeeder extends Seeder
{
    public function run(): void
    {
        $data = json_decode((string) file_get_contents(database_path('data/pages.json')), true, flags: JSON_THROW_ON_ERROR);
        $occasions = Occasion::query()->pluck('id', 'slug');

        foreach ($data['pages'] as $row) {
            $this->page($row);
        }

        foreach ($data['hero_scenes'] as $index => $row) {
            HeroScene::query()->firstOrCreate(['slug' => $row['slug']], [
                ...Arr::only($row, ['label', 'message', 'alt', 'card_x', 'card_y', 'card_rotate', 'tint_color']),
                'occasion_id' => $row['occasion'] === null ? null : ($occasions[$row['occasion']] ?? null),
                'sort_order' => $index + 1,
            ]);
        }

        if (CardNote::query()->exists()) {
            return;
        }

        $positions = [];

        foreach ($data['card_notes'] as $row) {
            // An occasion the owner has deleted since gets no notes.
            if (! isset($occasions[$row['occasion']])) {
                continue;
            }

            $positions[$row['occasion']] = ($positions[$row['occasion']] ?? 0) + 1;
            CardNote::query()->create([
                'occasion_id' => $occasions[$row['occasion']],
                'recipient' => $row['recipient'],
                'body' => $row['body'],
                'sender' => $row['sender'],
                'sort_order' => $positions[$row['occasion']],
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function page(array $row): void
    {
        $page = Page::query()->withTrashed()->firstOrCreate(
            ['key' => $row['key']],
            Arr::only($row, ['title', 'lead', 'seo_title', 'is_visible']),
        );

        foreach ($row['sections'] as $index => $fields) {
            $section = $page->sections()->firstOrCreate(['key' => $fields['key']], [
                ...Arr::only($fields, ['eyebrow', 'title', 'body', 'cta_label']),
                'sort_order' => $index + 1,
            ]);

            // Items only with a new section: ones the owner removed stay removed.
            if (! $section->wasRecentlyCreated) {
                continue;
            }

            foreach ($fields['items'] as $position => $item) {
                $section->items()->create([...$item, 'sort_order' => $position + 1]);
            }
        }
    }
}
