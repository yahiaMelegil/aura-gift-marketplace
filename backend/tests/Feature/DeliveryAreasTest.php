<?php

use App\Models\AuditLog;
use App\Models\DeliveryArea;
use App\Services\ContentVersion;

function areaBody(array $changes = []): array
{
    return [...['name' => ['ar' => 'أريحا', 'en' => 'Jericho'], 'fee_agorot' => 4000, 'is_active' => true], ...$changes];
}

it('lists the active areas in their order, cacheable', function () {
    DeliveryArea::query()->where('sort_order', 1)->update(['is_active' => false]);

    $response = $this->getJson('/api/v1/delivery-areas')->assertOk()->assertHeader('ETag');

    expect($response->json('data'))->toHaveCount(5)
        ->and($response->json('data.0.name.en'))->toBe('Nablus')
        ->and(array_keys($response->json('data.0')))->toBe(['id', 'name', 'fee_agorot']);
});

it('tells the site the lowest fee of the active areas', function () {
    DeliveryArea::query()->where('sort_order', 1)->update(['fee_agorot' => 1500]);
    $this->getJson('/api/v1/settings')->assertJsonPath('data.delivery_fee_from_agorot', 1500);

    DeliveryArea::query()->where('sort_order', 1)->update(['is_active' => false]);
    $this->getJson('/api/v1/site')->assertJsonPath('data.settings.delivery_fee_from_agorot', 2500);
});

it('is for admins only', function () {
    $id = DeliveryArea::query()->value('id');
    $routes = [['GET', ''], ['POST', ''], ['GET', "/{$id}"], ['PUT', "/{$id}"], ['DELETE', "/{$id}"], ['PUT', '/reorder'], ['PATCH', "/{$id}/visibility"]];

    foreach ($routes as [$method, $path]) {
        $this->json($method, "/api/v1/admin/delivery-areas{$path}")->assertUnauthorized();
    }

    $staff = signIn(adminUser(['role' => 'staff']));

    foreach ($routes as [$method, $path]) {
        $body = $path === '/reorder' ? ['ids' => [$id]] : areaBody(['is_visible' => true]);
        $this->withHeaders($staff)->json($method, "/api/v1/admin/delivery-areas{$path}", $body)->assertForbidden();
    }
});

it('creates, edits, orders and deletes an area, with a trail and a new content version', function () {
    $auth = signIn(adminUser());
    $version = ContentVersion::current();

    $id = $this->withHeaders($auth)->postJson('/api/v1/admin/delivery-areas', areaBody())
        ->assertCreated()->assertJsonPath('data.fee_agorot', 4000)->json('data.id');
    $this->withHeaders($auth)->putJson("/api/v1/admin/delivery-areas/{$id}", areaBody(['fee_agorot' => 4500]))
        ->assertOk()->assertJsonPath('data.fee_agorot', 4500);
    $ids = DeliveryArea::query()->orderByDesc('sort_order')->pluck('id')->all();
    $this->withHeaders($auth)->putJson('/api/v1/admin/delivery-areas/reorder', ['ids' => $ids])->assertNoContent();
    $this->withHeaders($auth)->getJson('/api/v1/admin/delivery-areas?search=JERI')->assertJsonPath('meta.total', 1);
    $this->withHeaders($auth)->deleteJson("/api/v1/admin/delivery-areas/{$id}")->assertNoContent();

    expect(ContentVersion::current())->toBe($version + 4)
        ->and(AuditLog::query()->where('action', 'like', 'delivery_area.%')->orderBy('id')->pluck('action')->all())
        ->toBe(['delivery_area.created', 'delivery_area.updated', 'delivery_area.reordered', 'delivery_area.deleted'])
        ->and(DeliveryArea::withTrashed()->find($id))->not->toBeNull();
});

it('refuses a form someone else has saved and a bad fee', function () {
    $auth = signIn(adminUser());
    $id = DeliveryArea::query()->value('id');

    $this->withHeaders($auth)->putJson("/api/v1/admin/delivery-areas/{$id}", areaBody(['updated_at' => '2020-01-01T00:00:00+00:00']))->assertConflict();
    $this->withHeaders($auth)->postJson('/api/v1/admin/delivery-areas', areaBody(['fee_agorot' => -1]))->assertJsonValidationErrors('fee_agorot');
    $this->withHeaders($auth)->postJson('/api/v1/admin/delivery-areas', areaBody(['name' => ['ar' => 'أريحا']]))->assertJsonValidationErrors('name.en');
});

it('keeps one area active', function (string $method, string $path, array $body) {
    $auth = signIn(adminUser());
    $last = DeliveryArea::query()->firstOrFail();
    DeliveryArea::query()->whereKeyNot($last->id)->update(['is_active' => false]);

    $this->withHeaders($auth)->json($method, "/api/v1/admin/delivery-areas/{$last->id}{$path}", $body)
        ->assertConflict()->assertJsonPath('code', 'last_visible');

    expect($last->fresh()->is_active)->toBeTrue()->and($last->fresh()->trashed())->toBeFalse();
})->with([
    'switching off' => ['PATCH', '/visibility', ['is_visible' => false]],
    'saving it off' => ['PUT', '', areaBody(['is_active' => false])],
    'deleting' => ['DELETE', '', []],
]);
