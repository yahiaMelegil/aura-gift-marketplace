<?php

use App\Enums\Role;
use App\Models\AuditLog;
use App\Models\CardNote;
use App\Models\HeroScene;
use App\Models\Page;
use App\Models\Section;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

function sectionOf(string $page, string $key): Section
{
    return Section::query()->where('key', $key)->whereRelation('page', 'key', $page)->firstOrFail();
}

function pageOf(string $key): Page
{
    return Page::query()->where('key', $key)->firstOrFail();
}

/** @return array{ar: string, en: string} */
function both(string $text): array
{
    return ['ar' => $text, 'en' => $text];
}

/** @return array<string, mixed> */
function pageBody(Page $page, array $changes = []): array
{
    return ['title' => $page->title, 'is_visible' => $page->is_visible, ...$changes];
}

it('keeps every content route for signed-in admins', function () {
    $section = sectionOf('home', 'marquee');
    $item = $section->items()->firstOrFail();
    $routes = [
        ['get', '/card-notes'], ['post', '/card-notes'], ['get', '/card-notes/1'], ['put', '/card-notes/1'],
        ['delete', '/card-notes/1'], ['patch', '/card-notes/1/visibility'], ['put', '/card-notes/reorder'],
        ['get', '/hero-scenes'], ['get', '/hero-scenes/1'], ['put', '/hero-scenes/1'], ['put', '/hero-scenes/reorder'],
        ['post', '/hero-scenes/1/media/art'],
        ['get', '/pages'], ['get', '/pages/1'], ['put', '/pages/1'], ['post', '/pages/1/media/og'],
        ['get', '/sections'], ['get', "/sections/{$section->id}"], ['put', "/sections/{$section->id}"],
        ['patch', "/sections/{$section->id}/visibility"], ['put', '/sections/reorder'],
        ['post', "/sections/{$section->id}/media/image"],
        ['get', "/sections/{$section->id}/items"], ['post', "/sections/{$section->id}/items"],
        ['put', "/sections/{$section->id}/items/reorder"], ['put', "/sections/{$section->id}/items/{$item->id}"],
        ['delete', "/sections/{$section->id}/items/{$item->id}"], ['post', "/sections/{$section->id}/items/{$item->id}/media/image"],
    ];

    foreach ($routes as [$method, $path]) {
        $this->json($method, '/api/v1/admin'.$path)->assertUnauthorized();
    }

    $staff = signIn(adminUser(['role' => Role::Staff]));

    foreach ($routes as [$method, $path]) {
        // Reorder checks its ids before the Policy, as every list does.
        $body = str_ends_with($path, '/reorder') ? ['ids' => [1]] : [];
        $this->json($method, '/api/v1/admin'.$path, $body, $staff)->assertForbidden();
    }
});

it('lets only about, contact and the legal pages be hidden', function () {
    $admin = signIn(adminUser());

    foreach (['home', 'catalog', 'builder'] as $key) {
        $page = pageOf($key);
        $this->putJson("/api/v1/admin/pages/{$page->id}", pageBody($page, ['is_visible' => false]), $admin)
            ->assertUnprocessable()->assertJsonValidationErrorFor('is_visible');
    }

    foreach (['about', 'contact', 'privacy', 'terms', 'returns'] as $key) {
        $page = pageOf($key);
        $this->putJson("/api/v1/admin/pages/{$page->id}", pageBody($page, ['is_visible' => false]), $admin)
            ->assertOk()->assertJsonPath('data.is_visible', false);
    }
});

it('saves a page as plain blocks and refuses a stale form', function () {
    $admin = signIn(adminUser());
    $page = pageOf('privacy');
    $blocks = [['type' => 'heading', 'text' => both('<b>عنوان</b>')], ['type' => 'list', 'text' => both("أ\nب")]];
    $body = pageBody($page, ['blocks' => $blocks, 'is_visible' => true, 'updated_at' => $page->updated_at->toIso8601String()]);

    $this->putJson("/api/v1/admin/pages/{$page->id}", $body, $admin)->assertOk()
        ->assertJsonPath('data.blocks.0.text.ar', '<b>عنوان</b>')->assertJsonPath('data.media', ['og' => []]);
    $this->getJson('/api/v1/pages/privacy')->assertJsonPath('data.blocks.1.text.ar', "أ\nب");
    $this->putJson("/api/v1/admin/pages/{$page->id}", [...$body, 'updated_at' => '2020-01-01T00:00:00+00:00'], $admin)->assertConflict();
    expect(AuditLog::query()->where('action', 'page.updated')->count())->toBe(1);
});

it('answers a page without blocks with an empty list, as the contract says', function () {
    $admin = signIn(adminUser());
    $page = pageOf('privacy');
    expect($page->blocks)->toBeNull();

    $this->getJson("/api/v1/admin/pages/{$page->id}", $admin)->assertOk()->assertJsonPath('data.blocks', []);
    $page->forceFill(['is_visible' => true])->save();
    $this->getJson('/api/v1/pages/privacy')->assertOk()->assertJsonPath('data.blocks', []);
});

it('refuses hiding an item of a fixed section', function () {
    $admin = signIn(adminUser());

    foreach ([['home', 'steps'], ['home', 'hero'], ['about', 'values']] as [$page, $key]) {
        $section = sectionOf($page, $key);
        $item = $section->items()->firstOrFail();
        $body = ['title' => $item->title, 'text' => $item->text, 'is_visible' => false];

        $this->putJson("/api/v1/admin/sections/{$section->id}/items/{$item->id}", array_filter($body, fn ($v) => $v !== null), $admin)
            ->assertUnprocessable()->assertJsonValidationErrorFor('is_visible');
    }
});

it('keeps one item shown in the marquee and the story', function () {
    $admin = signIn(adminUser());

    foreach ([['home', 'marquee'], ['about', 'story']] as [$page, $key]) {
        $section = sectionOf($page, $key);
        [$last, $hidden] = [$section->items()->orderBy('sort_order')->get()[0], $section->items()->orderBy('sort_order')->get()[1]];
        $section->items()->whereKeyNot($last->id)->update(['is_visible' => false]);
        $url = "/api/v1/admin/sections/{$section->id}/items";

        $this->putJson("{$url}/{$last->id}", ['text' => $last->text, 'is_visible' => false], $admin)
            ->assertConflict()->assertJsonPath('code', 'last_visible');
        $this->deleteJson("{$url}/{$last->id}", [], $admin)->assertConflict()->assertJsonPath('code', 'last_visible');
        // A hidden one is not the last shown.
        $this->deleteJson("{$url}/{$hidden->id}", [], $admin)->assertNoContent();
        expect($last->fresh()?->is_visible)->toBeTrue();
    }
});

it('adds up to the maximum and never changes a fixed count or order', function () {
    $admin = signIn(adminUser());
    $marquee = sectionOf('home', 'marquee');
    $url = "/api/v1/admin/sections/{$marquee->id}/items";

    foreach (range(5, 8) as $n) {
        $this->postJson($url, ['text' => both("عنصر {$n}"), 'is_visible' => true], $admin)->assertCreated();
    }

    $this->postJson($url, ['text' => both('تاسع'), 'is_visible' => true], $admin)->assertConflict()->assertJsonPath('code', 'item_limit');

    $steps = sectionOf('home', 'steps');
    $step = $steps->items()->firstOrFail();
    $this->postJson("/api/v1/admin/sections/{$steps->id}/items", ['title' => both('أ'), 'text' => both('ب'), 'is_visible' => true], $admin)
        ->assertConflict()->assertJsonPath('code', 'fixed_items');
    $this->deleteJson("/api/v1/admin/sections/{$steps->id}/items/{$step->id}", [], $admin)->assertConflict()->assertJsonPath('code', 'fixed_items');

    // A fixed count also keeps its places: the steps, the values and the hero captions cannot be moved.
    foreach ([$steps, sectionOf('about', 'values'), sectionOf('home', 'hero')] as $fixed) {
        $order = $fixed->items()->orderBy('sort_order')->pluck('id')->all();
        $this->putJson("/api/v1/admin/sections/{$fixed->id}/items/reorder", ['ids' => array_reverse($order)], $admin)
            ->assertUnprocessable()->assertJsonValidationErrors('ids');
        expect($fixed->items()->orderBy('sort_order')->pluck('id')->all())->toBe($order);
    }

    // An item of another section is not reachable through this one.
    $this->deleteJson("{$url}/{$step->id}", [], $admin)->assertNotFound();
});

it('takes only the free delivery placeholder', function () {
    $admin = signIn(adminUser());
    $marquee = sectionOf('home', 'marquee');
    $url = "/api/v1/admin/sections/{$marquee->id}/items";

    $this->postJson($url, ['text' => both('توصيل مجاني فوق {free_delivery}'), 'is_visible' => true], $admin)->assertCreated();

    foreach (['{price}', 'فوق {free_delivery', 'x}', '{{free_delivery}}'] as $text) {
        $this->postJson($url, ['text' => both($text), 'is_visible' => true], $admin)->assertUnprocessable()->assertJsonValidationErrorFor('text.ar');
    }

    $page = pageOf('about');
    $this->putJson("/api/v1/admin/pages/{$page->id}", pageBody($page, ['lead' => both('{name}')]), $admin)->assertUnprocessable();
    $this->putJson("/api/v1/admin/pages/{$page->id}", pageBody($page, ['blocks' => [['type' => 'paragraph', 'text' => both('{name}')]]]), $admin)->assertUnprocessable();
    $hero = sectionOf('home', 'hero');
    $this->putJson("/api/v1/admin/sections/{$hero->id}", ['body' => both('{name}'), 'is_visible' => true], $admin)->assertUnprocessable();
});

it('takes only the texts a section draws, shows and hides it and orders its page', function () {
    $admin = signIn(adminUser());
    $band = sectionOf('home', 'type_band');

    $this->putJson("/api/v1/admin/sections/{$band->id}", ['title' => both('أ'), 'is_visible' => true], $admin)
        ->assertUnprocessable()->assertJsonValidationErrorFor('title');
    $this->patchJson("/api/v1/admin/sections/{$band->id}/visibility", ['is_visible' => false], $admin)->assertOk()
        ->assertJsonPath('data.page_key', 'home')->assertJsonPath('data.max_items', 0);
    $this->getJson('/api/v1/home')->assertJsonCount(8, 'data.sections');

    $ids = Section::query()->orderByDesc('page_id')->orderByDesc('sort_order')->pluck('id')->all();
    $this->putJson('/api/v1/admin/sections/reorder', ['ids' => array_slice($ids, 1)], $admin)->assertUnprocessable();
    $this->putJson('/api/v1/admin/sections/reorder', ['ids' => $ids], $admin)->assertNoContent();
    $this->getJson('/api/v1/home')->assertJsonPath('data.sections.0.key', 'brand');
    expect(sectionOf('about', 'values')->sort_order)->toBe(1);

    $this->getJson('/api/v1/admin/sections?page_key=about', $admin)->assertJsonCount(2, 'data');
});

it('edits, orders and hides the card notes', function () {
    $admin = signIn(adminUser());
    $occasion = CardNote::query()->firstOrFail()->occasion_id;
    $body = ['occasion_id' => $occasion, 'recipient' => both('ليان'), 'body' => both('كل عام'), 'sender' => both('أمك'), 'is_visible' => true];

    $id = $this->postJson('/api/v1/admin/card-notes', $body, $admin)->assertCreated()->json('data.id');
    $this->putJson("/api/v1/admin/card-notes/{$id}", [...$body, 'body' => both(str_repeat('ا', 141))], $admin)->assertUnprocessable();
    $this->getJson('/api/v1/admin/card-notes?search='.urlencode('ليان'), $admin)->assertJsonPath('data.0.id', $id);
    $this->patchJson("/api/v1/admin/card-notes/{$id}/visibility", ['is_visible' => false], $admin)->assertOk()->assertJsonPath('data.is_visible', false);
    $ids = CardNote::query()->orderByDesc('id')->pluck('id')->all();
    $this->putJson('/api/v1/admin/card-notes/reorder', ['ids' => $ids], $admin)->assertNoContent();
    $this->deleteJson("/api/v1/admin/card-notes/{$id}", [], $admin)->assertNoContent();
    expect(CardNote::query()->find($id))->toBeNull();
});

it('edits and orders the three hero scenes, never more or fewer', function () {
    $admin = signIn(adminUser());
    $scene = HeroScene::query()->where('slug', 'birthday')->firstOrFail();
    $body = [
        'label' => both('ميلاد'), 'message' => both('لك'), 'alt' => both('صندوق'), 'occasion_id' => null,
        'card_x' => 50.5, 'card_y' => 40, 'card_rotate' => -3.5, 'tint_color' => '#112233',
    ];

    $this->putJson("/api/v1/admin/hero-scenes/{$scene->id}", $body, $admin)->assertOk()
        ->assertJsonPath('data.card_rotate', -3.5)->assertJsonPath('data.media', ['art' => [], 'icon' => []]);
    $this->putJson("/api/v1/admin/hero-scenes/{$scene->id}", [...$body, 'tint_color' => 'red'], $admin)->assertUnprocessable();
    $ids = HeroScene::query()->orderByDesc('sort_order')->pluck('id')->all();
    $this->putJson('/api/v1/admin/hero-scenes/reorder', ['ids' => $ids], $admin)->assertNoContent();
    $this->getJson('/api/v1/home')->assertJsonPath('data.hero_scenes.0.slug', 'congratulations');
    $this->postJson('/api/v1/admin/hero-scenes', $body, $admin)->assertStatus(405);
    $this->deleteJson("/api/v1/admin/hero-scenes/{$scene->id}", [], $admin)->assertStatus(405);
});

it('gives phones the main hero picture until one of their own is uploaded', function () {
    Storage::fake('public');
    $admin = signIn(adminUser());
    $hero = sectionOf('catalog', 'hero');
    $url = "/api/v1/admin/sections/{$hero->id}/media";

    $this->post("{$url}/image", ['file' => UploadedFile::fake()->image('wide.png', 1440, 720)], $admin)->assertCreated()
        ->assertJsonPath('data.width', 1440)->assertJsonPath('data.height', 720);

    $section = $this->getJson('/api/v1/pages/catalog')->json('data.sections.0');
    expect($section['mobile_image'])->toEqual($section['images'][0]);

    $this->post("{$url}/image_mobile", ['file' => UploadedFile::fake()->image('phone.png', 760, 398)], $admin)->assertCreated();

    $section = $this->getJson('/api/v1/pages/catalog')->json('data.sections.0');
    expect($section['mobile_image']['width'])->toBe(760)
        ->and($section['images'])->toHaveCount(1)
        ->and($section['images'][0]['width'])->toBe(1440);
});

it('checks the size, type and collection of each upload', function () {
    Storage::fake('public');
    $admin = signIn(adminUser());
    $scene = HeroScene::query()->firstOrFail();
    $story = sectionOf('about', 'story');
    $hero = sectionOf('home', 'hero');
    $caption = $hero->items()->firstOrFail();
    $png = fn (int $w, int $h) => ['file' => UploadedFile::fake()->image('p.png', $w, $h)];

    $this->post("/api/v1/admin/hero-scenes/{$scene->id}/media/art", ['file' => UploadedFile::fake()->image('a.jpg', 1672, 941)], $admin)
        ->assertUnprocessable();
    $this->post("/api/v1/admin/hero-scenes/{$scene->id}/media/art", $png(1671, 941), $admin)->assertUnprocessable();
    $this->post("/api/v1/admin/hero-scenes/{$scene->id}/media/art", $png(1672, 941), $admin)->assertCreated()
        ->assertJsonPath('data.variants.1.width', 720);
    $this->post("/api/v1/admin/hero-scenes/{$scene->id}/media/icon", $png(200, 200), $admin)->assertCreated()->assertJsonPath('data.width', 96);
    $this->post("/api/v1/admin/pages/{$story->page_id}/media/og", $png(1200, 630), $admin)->assertCreated();
    $this->post("/api/v1/admin/sections/{$story->id}/media/image", $png(1440, 810), $admin)->assertCreated();
    // The story has no phone picture, and the band no picture at all.
    $this->post("/api/v1/admin/sections/{$story->id}/media/image_mobile", $png(1440, 810), $admin)->assertNotFound();
    $this->post('/api/v1/admin/sections/'.sectionOf('home', 'type_band')->id.'/media/image', $png(1440, 810), $admin)->assertNotFound();
    // A caption keeps its proportions.
    $this->post("/api/v1/admin/sections/{$hero->id}/items/{$caption->id}/media/image", $png(1280, 800), $admin)->assertCreated()
        ->assertJsonPath('data.width', 640)->assertJsonPath('data.height', 400);
    $this->getJson('/api/v1/home')->assertJsonPath('data.sections.0.items.0.image.height', 400)
        ->assertJsonPath('data.hero_scenes.0.art.width', 1672);
});
