<?php

use App\Models\CardNote;
use App\Models\HeroScene;
use App\Models\Occasion;
use App\Models\Page;
use App\Models\Section;
use App\Models\SectionItem;
use Database\Seeders\PageContentSeeder;

/** @return array<string, mixed> The file generated from the frontend. */
function pageSeed(): array
{
    return json_decode((string) file_get_contents(database_path('data/pages.json')), true, flags: JSON_THROW_ON_ERROR);
}

it('serves the home page with the words the site shows today', function () {
    $seed = pageSeed();
    $home = $this->getJson('/api/v1/home')->assertOk()->json('data');

    expect(array_column($home['sections'], 'key'))
        ->toBe(['hero', 'marquee', 'steps', 'featured', 'notes', 'atelier', 'occasions', 'type_band', 'brand']);

    foreach ($seed['pages'][0]['sections'] as $index => $section) {
        foreach (['eyebrow', 'title', 'body', 'cta_label'] as $field) {
            expect($home['sections'][$index][$field])->toEqual($section[$field] ?? null);
        }

        expect(array_column($home['sections'][$index]['items'], 'text'))->toEqual(array_map(fn (array $item) => $item['text'] ?? null, $section['items']));
    }

    expect(array_column($home['hero_scenes'], 'slug'))->toBe(['birthday', 'thank-you', 'congratulations'])
        ->and(array_column($home['hero_scenes'], 'occasion'))->toBe(['birthdays', 'thank-you', null])
        ->and(array_column($home['hero_scenes'], 'tint_color'))->toBe(['#F5D6DB', '#E0E8D8', '#F1E0C5'])
        ->and($home['hero_scenes'][0]['art'])->toBeNull()
        ->and($home['hero_scenes'][0]['icon'])->toBeNull()
        ->and($home['card_notes'])->toHaveCount(count($seed['card_notes']))
        ->and($home)->not->toHaveKeys(['featured', 'occasions']);
});

it('leaves out hidden sections, items and notes, and notes of hidden or deleted occasions', function () {
    Section::query()->where('key', 'steps')->update(['is_visible' => false]);
    SectionItem::query()->whereRelation('section', 'key', 'marquee')->orderBy('sort_order')->first()?->update(['is_visible' => false]);
    $hidden = Occasion::query()->where('slug', 'birthdays')->firstOrFail();
    $hidden->update(['is_visible' => false]);
    Occasion::query()->where('slug', 'thank-you')->firstOrFail()->delete();

    $home = $this->getJson('/api/v1/home')->json('data');
    $marquee = collect($home['sections'])->firstWhere('key', 'marquee');
    $occasions = array_column($home['card_notes'], 'occasion');

    expect(array_column($home['sections'], 'key'))->not->toContain('steps')
        ->and($marquee['items'])->toHaveCount(3)
        ->and($occasions)->not->toContain('birthdays', 'thank-you')
        ->and(array_column($home['hero_scenes'], 'occasion'))->toBe([null, null, null]);
});

it('serves a shown page and answers 404 for a hidden or unknown one', function () {
    $this->getJson('/api/v1/pages/about')->assertOk()
        ->assertJsonPath('data.key', 'about')
        ->assertJsonPath('data.blocks', [])
        ->assertJsonPath('data.sections.*.key', ['story', 'values'])
        ->assertJsonPath('data.sections.0.images', [])
        ->assertJsonPath('data.sections.0.mobile_image', null);

    foreach (['privacy', 'terms', 'returns', 'nothing'] as $key) {
        $this->getJson("/api/v1/pages/{$key}")->assertNotFound();
    }
});

it('takes a hidden page out of both menus and the titles, and answers 404 for it', function () {
    Page::query()->where('key', 'about')->update(['is_visible' => false]);

    $this->getJson('/api/v1/pages/about')->assertNotFound();
    $this->getJson('/api/v1/site')
        ->assertJsonPath('data.menus.header.*.route_key', ['home', 'gift-boxes', 'build-your-box', 'contact'])
        ->assertJsonPath('data.menus.footer.*.route_key', ['gift-boxes', 'build-your-box', 'contact'])
        ->assertJsonMissingPath('data.page_titles.about');
});

it('gives no hero title when the section is hidden or its title emptied', function () {
    $hero = Section::query()->where('key', 'hero')->whereRelation('page', 'key', 'home')->firstOrFail();

    $hero->update(['is_visible' => false]);
    $this->getJson('/api/v1/site')->assertJsonPath('data.hero_title', null);

    $hero->update(['is_visible' => true, 'title' => null]);
    $this->getJson('/api/v1/site')->assertJsonPath('data.hero_title', null);
});

it('adds nothing twice and keeps what was edited', function () {
    Page::query()->where('key', 'about')->firstOrFail()->update(['title' => ['ar' => 'معدل', 'en' => 'Edited']]);
    SectionItem::query()->whereRelation('section', 'key', 'marquee')->first()?->delete();
    $counts = fn () => [Page::count(), Section::count(), SectionItem::count(), HeroScene::count(), CardNote::count()];
    $before = $counts();

    (new PageContentSeeder)->run();

    expect($counts())->toBe($before)
        ->and(Page::query()->where('key', 'about')->firstOrFail()->title['en'])->toBe('Edited');
});
