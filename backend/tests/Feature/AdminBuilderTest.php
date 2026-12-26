<?php

use App\Models\AuditLog;
use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\ContentVersion;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
});

/** A valid form of each kind. */
function optionBody(string $kind, array $changes = []): array
{
    $common = ['slug' => 'new-one', 'name' => ['ar' => 'جديد', 'en' => 'New'], 'price_agorot' => 1000, 'is_visible' => true];

    return [...$common, ...match ($kind) {
        'packagings' => ['description' => ['ar' => 'وصف', 'en' => 'Text'], 'capacity' => 6],
        'box-items' => ['slots' => 2, 'is_available' => true],
        'card-styles' => ['bg_color' => '#FFFFFF', 'ink_color' => '#000000', 'text_area' => ['top' => 10, 'right' => 10, 'bottom' => 10, 'left' => 10]],
    }, ...$changes];
}

function builderPhoto(int $width, int $height): UploadedFile
{
    ob_start();
    $image = imagecreatetruecolor($width, $height);
    imagefill($image, 0, 0, random_int(0, 0xFFFFFF));
    imagepng($image);
    $path = tempnam(sys_get_temp_dir(), 'test-');
    file_put_contents($path, (string) ob_get_clean());

    return new UploadedFile($path, 'picture.png', null, null, true);
}

dataset('kinds', [
    'packagings' => ['packagings', Packaging::class, 'packaging', 4],
    'box items' => ['box-items', BoxItem::class, 'box_item', 10],
    'card styles' => ['card-styles', CardStyle::class, 'card_style', 3],
]);

it('is for admins only', function (string $kind, string $model) {
    $id = $model::query()->value('id');
    $routes = [
        ['GET', ''], ['POST', ''], ['GET', "/{$id}"], ['PUT', "/{$id}"], ['DELETE', "/{$id}"], ['PUT', '/reorder'],
        ['PATCH', "/{$id}/visibility"], ['POST', "/{$id}/media/".($kind === 'card-styles' ? 'paper' : 'image')],
    ];

    foreach ($routes as [$method, $path]) {
        $this->json($method, "/api/v1/admin/{$kind}{$path}")->assertUnauthorized();
    }

    $staff = signIn(adminUser(['role' => 'staff']));

    foreach ($routes as [$method, $path]) {
        $body = $method === 'PUT' && $path === '/reorder' ? ['ids' => [$id]] : optionBody($kind);
        $this->json($method, "/api/v1/admin/{$kind}{$path}", $body, $staff)->assertForbidden();
    }

    expect($model::query()->count())->toBeGreaterThan(2);
})->with('kinds');

it('lists, searches, creates, shows, updates, hides, reorders and deletes', function (string $kind, string $model, string $action, int $count) {
    $admin = signIn(adminUser());
    $base = "/api/v1/admin/{$kind}";

    $this->getJson($base, $admin)->assertOk()->assertJsonPath('meta.total', $count);
    $version = ContentVersion::current();

    $id = $this->postJson($base, optionBody($kind), $admin)->assertCreated()->json('data.id');
    expect($model::query()->find($id)->sort_order)->toBe($count + 1);
    $this->getJson($base.'?search=NEW', $admin)->assertJsonPath('meta.total', 1);

    $seen = $this->getJson("{$base}/{$id}", $admin)->assertOk()->json('data.updated_at');
    $this->putJson("{$base}/{$id}", optionBody($kind, ['price_agorot' => 2000, 'updated_at' => $seen]), $admin)
        ->assertOk()->assertJsonPath('data.price_agorot', 2000);
    $this->travel(5)->seconds();
    $this->putJson("{$base}/{$id}", optionBody($kind, ['price_agorot' => 3000]), $admin)->assertOk();
    $this->putJson("{$base}/{$id}", optionBody($kind, ['price_agorot' => 4000, 'updated_at' => $seen]), $admin)->assertStatus(409);

    $this->patchJson("{$base}/{$id}/visibility", ['is_visible' => false], $admin)->assertOk()->assertJsonPath('data.is_visible', false);

    $ids = $model::query()->orderByDesc('sort_order')->pluck('id')->all();
    $this->putJson("{$base}/reorder", ['ids' => $ids], $admin)->assertNoContent();
    expect($model::query()->orderBy('sort_order')->pluck('id')->all())->toBe($ids);
    $this->putJson("{$base}/reorder", ['ids' => [$id]], $admin)->assertUnprocessable();

    $this->deleteJson("{$base}/{$id}", [], $admin)->assertNoContent();
    $this->getJson("{$base}/{$id}", $admin)->assertNotFound();
    // A deleted record keeps its slug.
    $this->postJson($base, optionBody($kind), $admin)->assertUnprocessable()->assertJsonValidationErrorFor('slug', 'errors');

    expect($model::withTrashed()->find($id)->trashed())->toBeTrue()
        ->and(ContentVersion::current())->toBeGreaterThan($version)
        ->and(AuditLog::query()->where('action', 'like', "{$action}.%")->pluck('action')->all())->toContain(
            "{$action}.created", "{$action}.updated", "{$action}.visibility", "{$action}.reordered", "{$action}.deleted",
        );
})->with('kinds');

it('refuses bad values', function (string $kind, array $change, string $field) {
    $this->postJson("/api/v1/admin/{$kind}", optionBody($kind, $change), signIn(adminUser()))
        ->assertUnprocessable()->assertJsonValidationErrorFor($field, 'errors');
})->with([
    ['packagings', ['capacity' => 0], 'capacity'],
    ['packagings', ['capacity' => 31], 'capacity'],
    ['packagings', ['price_agorot' => -1], 'price_agorot'],
    ['packagings', ['price_agorot' => 10.5], 'price_agorot'],
    ['packagings', ['name' => ['ar' => 'اسم']], 'name.en'],
    ['box-items', ['slots' => 0], 'slots'],
    ['box-items', ['slug' => 'Bad Slug'], 'slug'],
    ['card-styles', ['bg_color' => 'red'], 'bg_color'],
    ['card-styles', ['text_area' => ['top' => 50, 'right' => 10, 'bottom' => 50, 'left' => 10]], 'text_area'],
    ['card-styles', ['text_area' => ['top' => 10]], 'text_area.left'],
]);

it('stores WebP copies and replaces the picture on a new upload', function (string $kind, string $collection, array $sizes) {
    $admin = [...signIn(adminUser()), 'Accept' => 'application/json'];
    $model = ['packagings' => Packaging::class, 'box-items' => BoxItem::class, 'card-styles' => CardStyle::class][$kind];
    $record = $model::query()->orderBy('sort_order')->first();
    $url = "/api/v1/admin/{$kind}/{$record->id}/media/{$collection}";
    [$width, $height] = $sizes[0];

    $this->post($url, ['file' => builderPhoto($width - 1, $height)], $admin)->assertUnprocessable();
    $this->post($url, ['file' => builderPhoto($width, $height)], $admin)->assertCreated();
    $second = $this->post($url, ['file' => builderPhoto($width + 40, $height + 40), 'alt_ar' => 'صورة', 'alt_en' => 'Picture'], $admin)->assertCreated()->json('data');

    expect($record->fresh()->getMedia($collection))->toHaveCount(1)
        ->and(array_map(fn (array $v) => [$v['width'], $v['height']], $second['variants']))->toBe($sizes)
        ->and($second['url'])->toStartWith('https://cdn.example.test/media/')->toEndWith('.webp')
        ->and($second['alt'])->toBe(['ar' => 'صورة', 'en' => 'Picture']);

    $list = ['packagings' => 'packagings', 'box-items' => 'items', 'card-styles' => 'card_styles'][$kind];
    $this->getJson('/api/v1/builder')->assertJsonPath("data.{$list}.0.{$collection}.id", $second['id']);

    $this->deleteJson("/api/v1/admin/media/{$second['id']}", [], $admin)->assertNoContent();
    $this->getJson('/api/v1/builder')->assertJsonPath("data.{$list}.0.{$collection}", null);
})->with([
    ['packagings', 'image', [[768, 512], [360, 240]]],
    ['box-items', 'image', [[480, 384]]],
    ['card-styles', 'paper', [[320, 320]]],
    ['card-styles', 'preview', [[640, 640]]],
]);

it('has no other collection', function () {
    $id = CardStyle::query()->value('id');

    $this->postJson("/api/v1/admin/card-styles/{$id}/media/image", [], signIn(adminUser()))->assertNotFound();
});

it('keeps the last packaging and card design on the site', function (string $kind, string $model) {
    $admin = signIn(adminUser());
    $ids = $model::query()->orderBy('sort_order')->pluck('id')->all();
    $last = array_shift($ids);
    $hidden = array_shift($ids);
    $base = "/api/v1/admin/{$kind}";

    $this->patchJson("{$base}/{$hidden}/visibility", ['is_visible' => false], $admin)->assertOk();

    foreach ($ids as $id) {
        $this->deleteJson("{$base}/{$id}", [], $admin)->assertNoContent();
    }

    $version = ContentVersion::current();
    $form = $this->getJson("{$base}/{$last}", $admin)->json('data');

    foreach ([
        fn () => $this->patchJson("{$base}/{$last}/visibility", ['is_visible' => false], $admin),
        fn () => $this->deleteJson("{$base}/{$last}", [], $admin),
        fn () => $this->putJson("{$base}/{$last}", [...$form, 'is_visible' => false], $admin),
    ] as $attempt) {
        $response = $attempt()->assertStatus(409)->assertJsonPath('code', 'last_visible');
        expect($response->json('message'))->toContain('الباني لا يعمل بدونه');
    }

    expect($model::query()->where('is_visible', true)->pluck('id')->all())->toBe([$last])
        ->and(ContentVersion::current())->toBe($version);
    // Editing it while it stays shown, and removing a hidden one, are both fine.
    $this->putJson("{$base}/{$last}", [...$form, 'price_agorot' => 100], $admin)->assertOk();
    $this->deleteJson("{$base}/{$hidden}", [], $admin)->assertNoContent();
})->with([['packagings', Packaging::class], ['card-styles', CardStyle::class]]);

it('lets every piece be hidden or deleted', function () {
    $admin = signIn(adminUser());

    foreach (BoxItem::query()->pluck('id') as $id) {
        $this->patchJson("/api/v1/admin/box-items/{$id}/visibility", ['is_visible' => false], $admin)->assertOk();
        $this->deleteJson("/api/v1/admin/box-items/{$id}", [], $admin)->assertNoContent();
    }

    expect(BoxItem::query()->count())->toBe(0);
});
