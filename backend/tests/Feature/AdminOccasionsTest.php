<?php

use App\Models\AuditLog;
use App\Models\CardNote;
use App\Models\Occasion;
use App\Services\ContentVersion;

function occasion_(string $slug): Occasion
{
    return Occasion::query()->where('slug', $slug)->sole();
}

function occasionBody(array $changes = []): array
{
    return ['slug' => 'weddings', 'name' => ['ar' => 'زفاف', 'en' => 'Weddings'], 'is_visible' => true, ...$changes];
}

it('needs a sign-in on every route', function (string $method, string $path) {
    $this->json($method, $path)->assertUnauthorized();
})->with([
    ['GET', '/api/v1/admin/occasions'], ['POST', '/api/v1/admin/occasions'], ['GET', '/api/v1/admin/occasions/1'],
    ['PUT', '/api/v1/admin/occasions/1'], ['DELETE', '/api/v1/admin/occasions/1'],
    ['PATCH', '/api/v1/admin/occasions/1/visibility'], ['PUT', '/api/v1/admin/occasions/reorder'],
]);

it('refuses staff on every route', function () {
    $staff = signIn(adminUser(['role' => 'staff']));
    $id = occasion_('corporate')->id;

    $this->getJson('/api/v1/admin/occasions', $staff)->assertForbidden();
    $this->getJson("/api/v1/admin/occasions/{$id}", $staff)->assertForbidden();
    $this->postJson('/api/v1/admin/occasions', occasionBody(), $staff)->assertForbidden();
    $this->putJson("/api/v1/admin/occasions/{$id}", occasionBody(), $staff)->assertForbidden();
    $this->patchJson("/api/v1/admin/occasions/{$id}/visibility", ['is_visible' => false], $staff)->assertForbidden();
    $this->putJson('/api/v1/admin/occasions/reorder', ['ids' => [$id]], $staff)->assertForbidden();
    $this->deleteJson("/api/v1/admin/occasions/{$id}", [], $staff)->assertForbidden();
});

it('lists in order with pages and search', function () {
    $admin = signIn(adminUser());

    $this->getJson('/api/v1/admin/occasions', $admin)->assertOk()->assertJsonPath('meta.total', 7)->assertJsonPath('data.0.slug', 'birthdays');
    $this->getJson('/api/v1/admin/occasions?search=BABY', $admin)->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/admin/occasions?search='.urlencode('شكر'), $admin)->assertJsonCount(1, 'data');
});

it('creates at the end, bumps the version and audits', function () {
    $version = ContentVersion::current();

    $this->postJson('/api/v1/admin/occasions', occasionBody(), signIn(adminUser()))->assertCreated()->assertJsonPath('data.slug', 'weddings');

    expect(occasion_('weddings')->sort_order)->toBe(8)
        ->and(ContentVersion::current())->toBe($version + 1)
        ->and(AuditLog::query()->where('action', 'occasion.created')->count())->toBe(1);
});

it('refuses a bad or taken slug and a missing language', function () {
    $admin = signIn(adminUser());
    $send = fn (array $changes) => $this->postJson('/api/v1/admin/occasions', occasionBody($changes), $admin);

    $send(['slug' => 'Bad Slug'])->assertJsonValidationErrorFor('slug');
    $send(['slug' => 'corporate'])->assertJsonValidationErrorFor('slug');
    $send(['name' => ['ar' => 'x']])->assertJsonValidationErrorFor('name.en');
});

it('updates and refuses a form that is out of date', function () {
    $admin = signIn(adminUser());
    $occasion = occasion_('corporate');
    $body = occasionBody(['slug' => 'corporate', 'updated_at' => $occasion->updated_at->toIso8601String()]);

    $this->putJson("/api/v1/admin/occasions/{$occasion->id}", $body, $admin)->assertOk()->assertJsonPath('data.name.en', 'Weddings');
    $this->putJson("/api/v1/admin/occasions/{$occasion->id}", [...$body, 'updated_at' => '2020-01-01T00:00:00+00:00'], $admin)->assertConflict();
});

it('reorders every occasion at once', function () {
    $admin = signIn(adminUser());
    $ids = Occasion::query()->orderByDesc('sort_order')->pluck('id')->all();

    $this->putJson('/api/v1/admin/occasions/reorder', ['ids' => array_slice($ids, 1)], $admin)->assertUnprocessable();
    $this->putJson('/api/v1/admin/occasions/reorder', ['ids' => $ids], $admin)->assertNoContent();
    $this->getJson('/api/v1/occasions')->assertJsonPath('data.0.slug', 'corporate');
});

it('keeps an occasion that still has boxes and soft deletes an empty one', function () {
    $admin = signIn(adminUser());

    $this->deleteJson('/api/v1/admin/occasions/'.occasion_('thank-you')->id, [], $admin)->assertConflict();

    $id = occasion_('new-baby')->id;
    // The first card notes hold it too, without any box.
    $this->deleteJson("/api/v1/admin/occasions/{$id}", [], $admin)->assertConflict();
    CardNote::query()->where('occasion_id', $id)->delete();

    $this->deleteJson("/api/v1/admin/occasions/{$id}", [], $admin)->assertNoContent();
    $this->getJson("/api/v1/admin/occasions/{$id}", $admin)->assertNotFound();
    expect(Occasion::withTrashed()->find($id))->not->toBeNull();
});

it('puts an occasion on the home page or takes it off, and keeps the choice when it is not sent', function () {
    $admin = signIn(adminUser());
    $occasion = occasion_('corporate');
    $body = occasionBody(['slug' => 'corporate']);

    $this->putJson("/api/v1/admin/occasions/{$occasion->id}", [...$body, 'show_on_home' => true], $admin)->assertOk()->assertJsonPath('data.show_on_home', true);
    $this->putJson("/api/v1/admin/occasions/{$occasion->id}", $body, $admin)->assertOk()->assertJsonPath('data.show_on_home', true);
    $this->postJson('/api/v1/admin/occasions', occasionBody(), $admin)->assertCreated()->assertJsonPath('data.show_on_home', true);
    $this->putJson("/api/v1/admin/occasions/{$occasion->id}", [...$body, 'show_on_home' => 'maybe'], $admin)->assertJsonValidationErrorFor('show_on_home');
});
