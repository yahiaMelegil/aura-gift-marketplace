<?php

use App\Models\AuditLog;
use App\Models\MenuLink;
use App\Services\ContentVersion;

function link_(string $location, string $route): MenuLink
{
    return MenuLink::query()->where('location', $location)->where('route_key', $route)->sole();
}

function linkBody(array $changes = []): array
{
    return ['location' => 'footer', 'route_key' => 'privacy', 'label' => ['ar' => 'الخصوصية', 'en' => 'Privacy'], 'is_visible' => true, ...$changes];
}

it('needs a sign-in on every route', function (string $method, string $path) {
    $this->json($method, $path)->assertUnauthorized();
})->with([
    ['GET', '/api/v1/admin/menu-links'], ['POST', '/api/v1/admin/menu-links'], ['GET', '/api/v1/admin/menu-links/1'],
    ['PUT', '/api/v1/admin/menu-links/1'], ['DELETE', '/api/v1/admin/menu-links/1'],
    ['PATCH', '/api/v1/admin/menu-links/1/visibility'], ['PUT', '/api/v1/admin/menu-links/reorder'],
]);

it('refuses staff on every route', function () {
    $staff = signIn(adminUser(['role' => 'staff']));
    $id = link_('header', 'home')->id;

    $this->getJson('/api/v1/admin/menu-links', $staff)->assertForbidden();
    $this->getJson("/api/v1/admin/menu-links/{$id}", $staff)->assertForbidden();
    $this->postJson('/api/v1/admin/menu-links', linkBody(), $staff)->assertForbidden();
    $this->putJson("/api/v1/admin/menu-links/{$id}", linkBody(), $staff)->assertForbidden();
    $this->patchJson("/api/v1/admin/menu-links/{$id}/visibility", ['is_visible' => false], $staff)->assertForbidden();
    $this->putJson('/api/v1/admin/menu-links/reorder', ['ids' => [$id]], $staff)->assertForbidden();
    $this->deleteJson("/api/v1/admin/menu-links/{$id}", [], $staff)->assertForbidden();
});

it('lists header then footer in order, with pages and search', function () {
    $admin = signIn(adminUser());

    $this->getJson('/api/v1/admin/menu-links', $admin)->assertOk()
        ->assertJsonPath('meta', ['current_page' => 1, 'per_page' => 25, 'total' => 9, 'last_page' => 1])
        ->assertJsonPath('data.0.route_key', 'home')
        ->assertJsonPath('data.0.location', 'header')
        ->assertJsonPath('data.5.location', 'footer');
    $this->getJson('/api/v1/admin/menu-links?per_page=4&page=3', $admin)->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/admin/menu-links?search=gift', $admin)->assertJsonCount(2, 'data');
    $this->getJson('/api/v1/admin/menu-links?search='.urlencode('تواصل'), $admin)->assertJsonCount(2, 'data');
});

it('creates a link at the end of its menu, bumps the version and audits', function () {
    $version = ContentVersion::current();

    $this->postJson('/api/v1/admin/menu-links', linkBody(), signIn(adminUser()))->assertCreated()
        ->assertJsonStructure(['data' => ['id', 'created_at', 'updated_at']]);

    expect(link_('footer', 'privacy')->sort_order)->toBe(5)
        ->and(ContentVersion::current())->toBe($version + 1)
        ->and(AuditLog::query()->where('action', 'menu_link.created')->count())->toBe(1);
});

it('refuses a page twice in one menu, an unknown page and a missing language', function () {
    $admin = signIn(adminUser());

    $this->postJson('/api/v1/admin/menu-links', linkBody(['route_key' => 'about']), $admin)->assertUnprocessable()->assertJsonValidationErrorFor('route_key');
    $this->postJson('/api/v1/admin/menu-links', linkBody(['route_key' => 'blog']), $admin)->assertJsonValidationErrorFor('route_key');
    $this->postJson('/api/v1/admin/menu-links', linkBody(['location' => 'side']), $admin)->assertJsonValidationErrorFor('location');
    $this->postJson('/api/v1/admin/menu-links', linkBody(['label' => ['ar' => 'x']]), $admin)->assertJsonValidationErrorFor('label.en');
});

it('updates a link and refuses a form that is out of date', function () {
    $admin = signIn(adminUser());
    $link = link_('header', 'about');
    $body = linkBody(['location' => 'header', 'route_key' => 'about', 'label' => ['ar' => 'من نحن', 'en' => 'Who we are'], 'updated_at' => $link->updated_at->toIso8601String()]);

    $this->putJson("/api/v1/admin/menu-links/{$link->id}", $body, $admin)->assertOk()->assertJsonPath('data.label.en', 'Who we are');

    $this->putJson("/api/v1/admin/menu-links/{$link->id}", [...$body, 'updated_at' => '2020-01-01T00:00:00+00:00'], $admin)
        ->assertConflict()->assertJsonPath('code', 'conflict');
});

it('answers 404 for a link that does not exist', function () {
    $this->getJson('/api/v1/admin/menu-links/999999', signIn(adminUser()))->assertNotFound()->assertJsonPath('code', 'not_found');
});

it('hides, reorders and deletes, each changing the public menus', function () {
    $admin = signIn(adminUser());
    $version = ContentVersion::current();

    $this->patchJson('/api/v1/admin/menu-links/'.link_('header', 'home')->id.'/visibility', ['is_visible' => false], $admin)->assertOk();

    // Contact first in both menus: every id is sent, and each menu keeps its own order.
    $ids = MenuLink::query()->orderByRaw("route_key = 'contact' desc")->orderBy('sort_order')->pluck('id')->all();
    $this->putJson('/api/v1/admin/menu-links/reorder', ['ids' => $ids], $admin)->assertNoContent();

    $this->deleteJson('/api/v1/admin/menu-links/'.link_('footer', 'about')->id, [], $admin)->assertNoContent();

    $this->getJson('/api/v1/site')
        ->assertJsonPath('data.menus.header.*.route_key', ['contact', 'gift-boxes', 'build-your-box', 'about'])
        ->assertJsonPath('data.menus.footer.*.route_key', ['contact', 'gift-boxes', 'build-your-box']);
    expect(ContentVersion::current())->toBe($version + 3)
        ->and(AuditLog::query()->where('action', 'like', 'menu_link.%')->count())->toBe(3);
});

it('refuses an order that leaves links out or repeats one', function () {
    $admin = signIn(adminUser());
    $ids = MenuLink::query()->pluck('id')->all();

    $this->putJson('/api/v1/admin/menu-links/reorder', ['ids' => array_slice($ids, 1)], $admin)->assertJsonValidationErrorFor('ids');
    $this->putJson('/api/v1/admin/menu-links/reorder', ['ids' => [...$ids, $ids[0]]], $admin)->assertUnprocessable();
});
