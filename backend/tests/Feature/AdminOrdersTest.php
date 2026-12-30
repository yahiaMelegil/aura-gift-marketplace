<?php

use App\Models\AuditLog;
use App\Models\Order;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
});

/** An order made the way a customer makes one. */
function placedOrder(array $changes = []): int
{
    Cache::flush();
    $total = test()->postJson('/api/v1/quotes', ['lines' => [boxLine()], 'area_id' => orderBody()['area_id']])->json('data.total_agorot');
    order(['lines' => [boxLine()], 'expected_total_agorot' => $total, ...$changes])->assertCreated();

    return (int) Order::query()->max('id');
}

/** @param list<string> $steps */
function walk(array $auth, int $id, array $steps): void
{
    foreach ($steps as $step) {
        move($auth, $id, $step)->assertOk();
    }
}

function move(array $auth, int $id, string $to, array $changes = [])
{
    $from = Order::query()->findOrFail($id)->status->value;

    return test()->withHeaders($auth)->patchJson("/api/v1/admin/orders/{$id}/status", ['from' => $from, 'status' => $to, ...$changes]);
}

it('is for signed in admins and staff', function () {
    $id = placedOrder();
    $routes = [['GET', ''], ['GET', "/{$id}"], ['PATCH', "/{$id}/status"], ['POST', "/{$id}/notes"]];

    foreach ($routes as [$method, $path]) {
        $this->json($method, "/api/v1/admin/orders{$path}")->assertUnauthorized();
    }

    $staff = signIn(adminUser(['role' => 'staff']));
    $this->withHeaders($staff)->getJson('/api/v1/admin/orders')->assertOk()->assertJsonPath('meta.total', 1);
    move($staff, $id, 'confirmed')->assertOk();
});

it('lists the newest first with search and filters', function () {
    $this->travelTo('2026-12-30 21:30:00'); // 23:30 on the 30th in Hebron
    $first = placedOrder(['customer_name' => 'Huda']);
    $this->travelTo('2026-12-30 22:30:00'); // 00:30 on the 31st
    $second = placedOrder(['phone' => '0561111111']);
    $auth = signIn(adminUser());

    $ids = fn (string $query) => collect($this->withHeaders($auth)->getJson("/api/v1/admin/orders?{$query}")->assertOk()->json('data'))->pluck('id')->all();

    expect($ids(''))->toBe([$second, $first])
        ->and($ids('search=hud'))->toBe([$first])
        ->and($ids('search=056111'))->toBe([$second])
        ->and($ids('search=000002'))->toBe([$second])
        ->and($ids('from=2026-12-31'))->toBe([$second])
        ->and($ids('to=2026-12-30'))->toBe([$first])
        ->and($ids('status=confirmed'))->toBe([]);
});

it('moves one step at a time and keeps who and when', function () {
    $id = placedOrder();
    $auth = signIn(adminUser(['name' => 'Yara', 'role' => 'staff']));

    move($auth, $id, 'preparing')->assertConflict()->assertJsonPath('code', 'transition_not_allowed');
    walk($auth, $id, ['confirmed', 'preparing', 'out_for_delivery', 'delivered']);
    move($auth, $id, 'cancelled')->assertConflict();

    $history = $this->withHeaders($auth)->getJson("/api/v1/admin/orders/{$id}")->json('data.history');
    expect(array_column($history, 'to'))->toBe(['new', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'])
        ->and($history[0]['user'])->toBeNull()->and($history[4]['user'])->toBe('Yara')
        ->and(AuditLog::query()->where('action', 'order.status')->count())->toBe(4);
});

it('lets only an admin go back, with a note', function () {
    $id = placedOrder();
    $staff = signIn(adminUser(['role' => 'staff']));
    move($staff, $id, 'confirmed')->assertOk();
    move($staff, $id, 'new', ['note' => 'mistake'])->assertForbidden();

    $admin = signIn(adminUser());
    $this->app['auth']->forgetGuards(); // the test keeps the app, and with it the staff user, between requests
    move($admin, $id, 'new')->assertUnprocessable()->assertJsonValidationErrors('note');
    move($admin, $id, 'new', ['note' => '   '])->assertUnprocessable();
    move($admin, $id, 'new', ['note' => 'بالغلط'])->assertOk()->assertJsonPath('data.status', 'new');
});

it('opens a cancelled order again where it was, for an admin with a note', function () {
    $id = placedOrder();
    $auth = signIn(adminUser());
    walk($auth, $id, ['confirmed', 'preparing', 'cancelled']);

    move($auth, $id, 'new', ['note' => 'x'])->assertConflict();
    move($auth, $id, 'preparing')->assertUnprocessable();
    move($auth, $id, 'preparing', ['note' => 'الزبون رجع'])->assertOk();
    // Cancelled a second time from another place, it returns there.
    walk($auth, $id, ['out_for_delivery', 'cancelled']);
    move($auth, $id, 'out_for_delivery', ['note' => 'x'])->assertOk();
});

it('refuses a change made from an old screen', function () {
    $id = placedOrder();
    $auth = signIn(adminUser());
    move($auth, $id, 'confirmed')->assertOk();

    move($auth, $id, 'cancelled', ['from' => 'new'])->assertConflict()->assertJsonPath('code', 'stale_status');
    expect(Order::query()->findOrFail($id)->status->value)->toBe('confirmed');
});

it('keeps internal notes in the history', function () {
    $id = placedOrder();
    $auth = signIn(adminUser(['role' => 'staff']));

    $this->withHeaders($auth)->postJson("/api/v1/admin/orders/{$id}/notes", ['note' => ' اتصلت بالزبون '])
        ->assertCreated()
        ->assertJsonPath('data.history.1.note', 'اتصلت بالزبون')
        ->assertJsonPath('data.history.1.from', 'new')->assertJsonPath('data.history.1.to', 'new');
    $this->withHeaders($auth)->postJson("/api/v1/admin/orders/{$id}/notes", ['note' => ''])->assertUnprocessable();
});
