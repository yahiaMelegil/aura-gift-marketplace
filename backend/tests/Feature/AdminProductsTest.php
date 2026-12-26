<?php

use App\Models\AuditLog;
use App\Models\Occasion;
use App\Models\Product;
use App\Services\ContentVersion;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
});

function box(string $slug): Product
{
    return Product::query()->where('slug', $slug)->sole();
}

function boxBody(array $changes = []): array
{
    return [
        'slug' => 'new-box', 'name' => ['ar' => 'صندوق', 'en' => 'Box'], 'description' => ['ar' => 'وصف', 'en' => 'Text'],
        'price_agorot' => 10000, 'is_available' => true, 'is_visible' => true, ...$changes,
    ];
}

function photo(int $width = 800, int $height = 900, string $format = 'jpeg'): UploadedFile
{
    ob_start();
    $image = imagecreatetruecolor($width, $height);
    imagefill($image, 0, 0, random_int(0, 0xFFFFFF));
    match ($format) {
        'png' => imagepng($image),
        'gif' => imagegif($image),
        default => imagejpeg($image),
    };
    $path = tempnam(sys_get_temp_dir(), 'test-');
    file_put_contents($path, (string) ob_get_clean());

    return new UploadedFile($path, 'photo.'.$format, null, null, true);
}

function send(int $product, UploadedFile $file, array $headers, array $extra = [])
{
    return test()->post("/api/v1/admin/products/{$product}/media/gallery", ['file' => $file, ...$extra], [...$headers, 'Accept' => 'application/json']);
}

it('needs a sign-in on every route', function (string $method, string $path) {
    $this->json($method, $path)->assertUnauthorized();
})->with([
    ['GET', '/api/v1/admin/products'], ['POST', '/api/v1/admin/products'], ['GET', '/api/v1/admin/products/1'],
    ['PUT', '/api/v1/admin/products/1'], ['DELETE', '/api/v1/admin/products/1'], ['PUT', '/api/v1/admin/products/reorder'],
    ['PUT', '/api/v1/admin/products/featured'], ['PATCH', '/api/v1/admin/products/1/visibility'],
    ['PATCH', '/api/v1/admin/products/1/availability'], ['POST', '/api/v1/admin/products/1/media/gallery'],
    ['PUT', '/api/v1/admin/products/1/media/reorder'],
]);

it('lets staff read and set availability, and nothing else', function () {
    $staff = signIn(adminUser(['role' => 'staff']));
    $id = box('pearl-letter')->id;

    $this->getJson('/api/v1/admin/products', $staff)->assertOk();
    $this->getJson("/api/v1/admin/products/{$id}", $staff)->assertOk();
    $this->patchJson("/api/v1/admin/products/{$id}/availability", ['is_available' => false], $staff)->assertOk()->assertJsonPath('data.is_available', false);

    $this->postJson('/api/v1/admin/products', boxBody(), $staff)->assertForbidden();
    $this->putJson("/api/v1/admin/products/{$id}", boxBody(), $staff)->assertForbidden();
    $this->deleteJson("/api/v1/admin/products/{$id}", [], $staff)->assertForbidden();
    $this->patchJson("/api/v1/admin/products/{$id}/visibility", ['is_visible' => false], $staff)->assertForbidden();
    $this->putJson('/api/v1/admin/products/reorder', ['ids' => [$id]], $staff)->assertForbidden();
    $this->putJson('/api/v1/admin/products/featured', ['ids' => [1, 2, 3]], $staff)->assertForbidden();
    send($id, photo(), $staff)->assertForbidden();
    $this->putJson("/api/v1/admin/products/{$id}/media/reorder", ['ids' => [1]], $staff)->assertForbidden();
});

it('lists with search and filters', function () {
    $admin = signIn(adminUser());
    $count = fn (string $query) => $this->getJson('/api/v1/admin/products?'.$query, $admin)->assertOk()->json('meta.total');
    box('quiet-hours')->update(['is_available' => false]);

    expect($count(''))->toBe(6)
        ->and($count('search=oud'))->toBe(1)
        ->and($count('search='.urlencode('حرير')))->toBe(1)
        ->and($count('occasion_id='.Occasion::query()->where('slug', 'thank-you')->value('id')))->toBe(2)
        ->and($count('is_available=0'))->toBe(1)
        ->and($count('is_visible=false'))->toBe(0);
});

it('creates a box with its occasions and contents, at the end', function () {
    $occasion = Occasion::query()->where('slug', 'corporate')->value('id');
    $version = ContentVersion::current();

    $this->postJson('/api/v1/admin/products', boxBody([
        'occasion_ids' => [$occasion], 'contents' => [['ar' => 'شمعة', 'en' => 'Candle']], 'badge' => ['ar' => 'جديد', 'en' => 'New'],
    ]), signIn(adminUser()))->assertCreated()
        ->assertJsonPath('data.occasion_ids', [$occasion])->assertJsonPath('data.contents.0.en', 'Candle')
        ->assertJsonPath('data.featured_position', null)->assertJsonPath('data.media.gallery', []);

    expect(box('new-box')->sort_order)->toBe(7)->and(ContentVersion::current())->toBe($version + 1);
});

it('refuses bad input', function (array $changes, string $field) {
    $this->postJson('/api/v1/admin/products', boxBody($changes), signIn(adminUser()))->assertJsonValidationErrorFor($field);
})->with([
    [['slug' => 'oud-evening'], 'slug'], [['price_agorot' => -1], 'price_agorot'], [['price_agorot' => 10.5], 'price_agorot'],
    [['badge' => ['ar' => 'x']], 'badge.en'], [['contents' => [['ar' => 'x']]], 'contents.0.en'], [['occasion_ids' => [999]], 'occasion_ids.0'],
    [['description' => ['en' => 'x']], 'description.ar'],
]);

it('updates, keeps what is not sent, and audits the price', function () {
    $admin = signIn(adminUser());
    $product = box('oud-evening');
    $body = boxBody([
        'slug' => 'oud-evening', 'name' => $product->texts('name'), 'description' => $product->texts('description'),
        'price_agorot' => 50000, 'updated_at' => $product->updated_at->toIso8601String(),
    ]);

    $this->putJson("/api/v1/admin/products/{$product->id}", $body, $admin)->assertOk()
        ->assertJsonPath('data.price_agorot', 50000)
        ->assertJsonPath('data.badge.en', 'Bestseller')
        ->assertJsonCount(2, 'data.occasion_ids');

    $log = AuditLog::query()->where('action', 'product.updated')->sole();
    expect($log->changes['from']['price_agorot'])->toBe(48500)->and($log->changes['to']['price_agorot'])->toBe(50000);

    $this->putJson("/api/v1/admin/products/{$product->id}", [...$body, 'updated_at' => '2020-01-01T00:00:00+00:00'], $admin)->assertConflict();
});

it('counts a change of occasions alone as a change', function () {
    $product = box('the-atelier');
    $version = ContentVersion::current();
    $this->travel(5)->seconds();

    $this->putJson("/api/v1/admin/products/{$product->id}", boxBody([
        'slug' => $product->slug, 'name' => $product->texts('name'), 'description' => $product->texts('description'),
        'price_agorot' => $product->price_agorot, 'occasion_ids' => [],
    ]), signIn(adminUser()))->assertOk()->assertJsonPath('data.occasion_ids', []);

    expect(ContentVersion::current())->toBe($version + 1)->and($product->fresh()->updated_at->gt($product->updated_at))->toBeTrue();
});

it('chooses exactly three visible featured boxes, in order', function () {
    $admin = signIn(adminUser());
    $ids = [box('the-atelier')->id, box('oud-evening')->id, box('pearl-letter')->id];
    $choose = fn (array $chosen) => $this->putJson('/api/v1/admin/products/featured', ['ids' => $chosen], $admin);

    $choose(array_slice($ids, 0, 2))->assertJsonValidationErrorFor('ids');
    $choose([...$ids, box('quiet-hours')->id])->assertJsonValidationErrorFor('ids');
    $choose([$ids[0], $ids[0], $ids[1]])->assertUnprocessable();
    $choose([$ids[0], $ids[1], 999])->assertJsonValidationErrorFor('ids');

    $choose($ids)->assertNoContent();

    expect(Product::query()->whereNotNull('featured_position')->orderBy('featured_position')->pluck('id')->all())->toBe($ids)
        ->and(AuditLog::query()->where('action', 'product.featured')->count())->toBe(1);
});

it('will not hide or delete a featured box', function () {
    $admin = signIn(adminUser());
    $featured = box('oud-evening');

    $this->patchJson("/api/v1/admin/products/{$featured->id}/visibility", ['is_visible' => false], $admin)->assertJsonValidationErrorFor('is_visible');
    $this->deleteJson("/api/v1/admin/products/{$featured->id}", [], $admin)->assertConflict();
    expect($featured->fresh()->is_visible)->toBeTrue();

    $other = box('quiet-hours');
    $this->patchJson("/api/v1/admin/products/{$other->id}/visibility", ['is_visible' => false], $admin)->assertOk();
    $this->deleteJson("/api/v1/admin/products/{$other->id}", [], $admin)->assertNoContent();
    expect(Product::withTrashed()->find($other->id))->not->toBeNull();
});

it('reorders every box at once', function () {
    $ids = Product::query()->orderByDesc('sort_order')->pluck('id')->all();

    $this->putJson('/api/v1/admin/products/reorder', ['ids' => $ids], signIn(adminUser()))->assertNoContent();

    $this->getJson('/api/v1/products')->assertJsonPath('data.0.slug', 'the-atelier');
});

it('stores gallery pictures as WebP crops, orders them and removes them', function () {
    $admin = signIn(adminUser());
    $id = box('oud-evening')->id;

    $first = send($id, photo(), $admin, ['alt_ar' => 'صندوق', 'alt_en' => 'Box'])->assertCreated()
        ->assertJsonPath('data.width', 720)->assertJsonPath('data.height', 720)->assertJsonPath('data.alt.en', 'Box')
        ->assertJsonCount(4, 'data.variants');
    $second = send($id, photo(1000, 800, 'png'), $admin)->assertCreated()->assertJsonPath('data.alt', null);

    $media = Media::query()->findOrFail($first->json('data.id'));
    [$width, $height, $type] = getimagesize($media->getPath('w480'));
    expect([$width, $height, $type])->toBe([480, 360, IMAGETYPE_WEBP])
        ->and($first->json('data.url'))->toStartWith('https://cdn.example.test/media/')->toContain('-w720.webp');

    $ids = [$second->json('data.id'), $first->json('data.id')];
    $this->putJson("/api/v1/admin/products/{$id}/media/reorder", ['ids' => [$ids[0]]], $admin)->assertUnprocessable();
    $this->putJson("/api/v1/admin/products/{$id}/media/reorder", ['ids' => $ids], $admin)->assertNoContent();
    expect(array_column($this->getJson('/api/v1/products')->json('data.0.images'), 'id'))->toBe($ids);

    // The guard remembers the last user between the requests of one test.
    app('auth')->forgetGuards();
    $this->deleteJson("/api/v1/admin/media/{$ids[0]}", [], signIn(adminUser(['role' => 'staff', 'email' => 'staff@example.test'])))->assertForbidden();
    app('auth')->forgetGuards();
    $this->deleteJson("/api/v1/admin/media/{$ids[0]}", [], $admin)->assertNoContent();
    expect(Media::query()->count())->toBe(1);
});

it('refuses a small picture, another format and a half described one', function () {
    $admin = signIn(adminUser());
    $id = box('oud-evening')->id;

    send($id, photo(700, 900), $admin)->assertJsonValidationErrorFor('file');
    send($id, photo(800, 800, 'gif'), $admin)->assertJsonValidationErrorFor('file');
    send($id, photo(), $admin, ['alt_ar' => 'صندوق'])->assertJsonValidationErrorFor('alt_en');
    expect(Media::query()->count())->toBe(0);
});
