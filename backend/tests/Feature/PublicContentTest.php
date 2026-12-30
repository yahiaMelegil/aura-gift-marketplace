<?php

use App\Models\MenuLink;
use App\Models\Setting;
use App\Services\ContentVersion;
use Database\Seeders\ContentSeeder;

it('serves what the site shows today, both languages, with empty contact details and no pictures yet', function () {
    $this->getJson('/api/v1/site')->assertOk()
        ->assertJsonPath('data.platform_name', ['ar' => 'أورا', 'en' => 'AURA'])
        ->assertJsonPath('data.footer_lead.en', 'Gift boxes designed with care and ready to give.')
        ->assertJsonPath('data.settings', ['phone' => '', 'email' => '', 'instagram' => '', 'whatsapp' => '', 'free_delivery_threshold_agorot' => 50000, 'default_delivery_fee_agorot' => 2500, 'delivery_fee_from_agorot' => 2500])
        ->assertJsonPath('data.logo', null)
        ->assertJsonPath('data.mark_light', null)
        ->assertJsonPath('data.mark_dark', null)
        ->assertJsonPath('data.menus.header.*.route_key', ['home', 'gift-boxes', 'build-your-box', 'about', 'contact'])
        ->assertJsonPath('data.menus.footer.*.route_key', ['gift-boxes', 'build-your-box', 'about', 'contact'])
        ->assertJsonPath('data.menus.header.1.label', ['ar' => 'صناديق الهدايا', 'en' => 'Gift Boxes'])
        ->assertJsonPath('data.content_version', 1);

    $this->getJson('/api/v1/site')
        ->assertJsonPath('data.page_titles.home', ['ar' => 'أورا | هدايا وصناديق هدايا', 'en' => 'AURA | Gifts & Gift Boxes'])
        ->assertJsonPath('data.hero_title', ['ar' => 'هدية تشبههم.', 'en' => 'A gift that feels like them.']);
    // The legal pages start hidden, so they have no title.
    expect(array_keys($this->getJson('/api/v1/site')->json('data.page_titles')))->toBe(['home', 'catalog', 'builder', 'about', 'contact']);
});

it('serves the contact settings without the private ones', function () {
    $this->getJson('/api/v1/settings')->assertOk()->assertExactJson(['data' => [
        'phone' => '', 'email' => '', 'instagram' => '', 'whatsapp' => '', 'free_delivery_threshold_agorot' => 50000,
        'default_delivery_fee_agorot' => 2500,
        'delivery_fee_from_agorot' => 2500,
    ]]);
});

it('leaves hidden links out of the menus', function () {
    MenuLink::query()->where('location', 'header')->where('route_key', 'about')->update(['is_visible' => false]);

    $this->getJson('/api/v1/site')->assertJsonPath('data.menus.header.*.route_key', ['home', 'gift-boxes', 'build-your-box', 'contact']);
});

it('sends an ETag and answers 304 until the content changes', function (string $path) {
    $first = $this->getJson($path)->assertOk();
    $etag = $first->headers->get('ETag');

    expect($etag)->not->toBeEmpty()
        ->and($first->headers->get('Cache-Control'))->toContain('public', 'max-age=60', 'stale-while-revalidate=600');

    $this->getJson($path, ['If-None-Match' => $etag])->assertStatus(304);
    // A proxy that compresses may weaken the tag; it still matches.
    $this->getJson($path, ['If-None-Match' => 'W/'.$etag])->assertStatus(304);

    ContentVersion::bump();

    $this->getJson($path, ['If-None-Match' => $etag])->assertOk();
})->with(['/api/v1/site', '/api/v1/settings']);

it('changes the ETag when the media address changes', function () {
    $before = $this->getJson('/api/v1/site')->headers->get('ETag');
    config(['filesystems.disks.media.url' => 'https://other.example.test/media']);

    expect($this->getJson('/api/v1/site')->headers->get('ETag'))->not->toBe($before);
});

it('never overwrites edited values or brings back deleted links when seeded again', function () {
    MenuLink::query()->where('location', 'footer')->where('route_key', 'about')->delete();
    Setting::query()->where('key', 'phone')->first()->update(['value' => '0599000000']);

    $this->seed(ContentSeeder::class);

    $this->getJson('/api/v1/site')
        ->assertJsonPath('data.settings.phone', '0599000000')
        ->assertJsonPath('data.menus.footer.*.route_key', ['gift-boxes', 'build-your-box', 'contact']);
});
