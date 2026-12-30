<?php

use App\Events\OrderPlaced;
use App\Models\BoxItem;
use App\Models\DeliveryArea;
use App\Models\Order;
use App\Models\Packaging;
use App\Models\Product;
use App\Services\OrderNumbers;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 10000]);
});

/** One ready-made box and one custom box to the first area: 100 + 287 + 25. */
function orderBody(array $changes = []): array
{
    return [...[
        'lines' => [productLine(), boxLine()],
        'area_id' => DeliveryArea::query()->orderBy('sort_order')->value('id'),
        'customer_name' => 'ليلى', 'phone' => '0599 123-456',
        'recipient_name' => 'Noor', 'recipient_phone' => '+970599654321',
        'address' => "شارع الإرسال\nالطابق 2", 'lang' => 'ar', 'expected_total_agorot' => 41200,
    ], ...$changes];
}

function order(array $changes = [], ?string $key = null)
{
    return test()->postJson('/api/v1/orders', orderBody($changes), ['Idempotency-Key' => $key ?? (string) Str::uuid(), 'Accept-Language' => 'ar']);
}

it('saves the order with frozen names and prices and answers with nothing personal', function () {
    Event::fake([OrderPlaced::class]);

    $response = order(['preferred_delivery_date' => now('Asia/Hebron')->toDateString(), 'notes' => 'قرب البنك'])
        ->assertCreated()->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonPath('data.number', 'AURA-'.now('Asia/Hebron')->year.'-000001')
        ->assertJsonPath('data.status', 'new')
        ->assertJsonPath('data.quote.subtotal_agorot', 38700)
        ->assertJsonPath('data.quote.delivery_fee_agorot', 2500)
        ->assertJsonPath('data.quote.total_agorot', 41200);

    expect(array_keys($response->json('data')))->toBe(['number', 'status', 'quote']);
    Event::assertDispatchedTimes(OrderPlaced::class, 1);

    $saved = Order::query()->sole();
    [$ready, $custom] = $saved->lines->all();
    expect($saved->phone)->toBe('0599123456')
        ->and($saved->address)->toContain("\n")
        ->and($custom->snapshot['packaging_price_agorot'])->toBe(4000)
        ->and($custom->snapshot['card']['price_agorot'])->toBe(1500)
        ->and($custom->items->sole()->unit_price_agorot)->toBe(5800)
        ->and($custom->card_message)->toBe('hi');

    // Later changes leave the order as it was.
    Product::query()->update(['price_agorot' => 1]);
    BoxItem::query()->update(['price_agorot' => 1]);
    DeliveryArea::query()->update(['fee_agorot' => 1, 'name' => ['ar' => 'غير', 'en' => 'Changed']]);

    $this->withHeaders(signIn(adminUser()))->getJson("/api/v1/admin/orders/{$saved->id}")->assertOk()
        ->assertJsonPath('data.total_agorot', 41200)
        ->assertJsonPath('data.area_name.en', 'Ramallah and al-Bireh')
        ->assertJsonPath('data.lines.0.unit_price_agorot', $ready->unit_price_agorot)
        ->assertJsonPath('data.lines.1.items.0.unit_price_agorot', 5800)
        ->assertJsonPath('data.lines.1.card.to', 'Noor')
        ->assertJsonPath('data.notification_status', null)
        ->assertJsonPath('data.history.0.to', 'new');
});

it('keeps its own copy of the pictures when new ones are uploaded', function () {
    $auth = signIn(adminUser());
    $box = Packaging::query()->where('slug', 'plum-petite')->sole();
    $item = BoxItem::query()->where('slug', 'dates')->sole();
    $upload = function (string $path, int $width, int $height) use ($auth): void {
        $this->withHeaders($auth)->post("/api/v1/admin/{$path}", ['file' => builderPhoto($width, $height)], ['Accept' => 'application/json'])->assertCreated();
    };
    $upload("packagings/{$box->id}/media/image", 768, 512);
    $upload("box-items/{$item->id}/media/image", 480, 384);

    order()->assertCreated();
    $line = Order::query()->sole()->lines->last();
    $copies = [$line->thumbnail_path, $line->items->sole()->thumbnail_path];

    $upload("packagings/{$box->id}/media/image", 768, 512);
    $this->withHeaders($auth)->deleteJson("/api/v1/admin/box-items/{$item->id}")->assertNoContent();

    foreach ($copies as $copy) {
        expect($copy)->toStartWith('orders/');
        Storage::disk('media')->assertExists($copy);
    }

    expect($line->snapshot['card']['thumbnail_path'])->toBeNull();
    $this->withHeaders($auth)->getJson('/api/v1/admin/orders/'.Order::query()->value('id'))
        ->assertJsonPath('data.lines.1.thumbnail', 'https://cdn.example.test/media/'.$copies[0]);
});

it('answers the same key with the same order', function () {
    $key = (string) Str::uuid();
    $number = order(key: $key)->assertCreated()->json('data.number');

    // Even after a price change: the order was made.
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 1]);
    order(key: strtoupper($key))->assertOk()->assertJsonPath('data.number', $number)->assertJsonPath('data.quote.total_agorot', 41200);

    expect(Order::query()->count())->toBe(1);
});

it('refuses the same key for a different cart', function () {
    $key = (string) Str::uuid();
    order(key: $key)->assertCreated();

    order(['lines' => [productLine(qty: 2)], 'expected_total_agorot' => 22500], $key)
        ->assertConflict()->assertJsonPath('code', 'idempotency_conflict')->assertJsonMissingPath('data');

    expect(Order::query()->count())->toBe(1);
});

it('asks again when the total is not the agreed one, and takes the same key after', function () {
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 12500]);
    $key = (string) Str::uuid();

    order(key: $key)->assertConflict()->assertJsonPath('code', 'price_changed')
        ->assertJsonPath('quote.lines.0.unit_price_agorot', 12500)->assertJsonPath('quote.total_agorot', 43700);
    expect(Order::query()->count())->toBe(0);

    order(['expected_total_agorot' => 43700], $key)->assertCreated();
});

it('orders nothing that is no longer offered', function () {
    Product::query()->where('slug', 'oud-evening')->update(['is_available' => false]);

    order()->assertUnprocessable()->assertJsonPath('problems.0.reason', 'product_unavailable');

    expect(Order::query()->count())->toBe(0)->and(DB::table('order_sequences')->count())->toBe(0);
});

it('refuses a bad form', function (array $changes, string $field) {
    order($changes)->assertUnprocessable()->assertJsonValidationErrors($field);
})->with([
    [['customer_name' => ''], 'customer_name'],
    [['customer_name' => "\u{202E}\u{200F}"], 'customer_name'],
    [['phone' => '12345'], 'phone'],
    [['phone' => 'call me maybe'], 'phone'],
    [['recipient_name' => null], 'recipient_name'],
    [['recipient_phone' => null], 'recipient_phone'],
    [['address' => null], 'address'],
    [['area_id' => null], 'area_id'],
    [['lang' => 'fr'], 'lang'],
    [['preferred_delivery_date' => '2020-01-01'], 'preferred_delivery_date'],
    [['preferred_delivery_date' => '2999-01-01'], 'preferred_delivery_date'],
    [['website' => 'http://spam.test'], 'website'],
    [['notes' => str_repeat('a', 501)], 'notes'],
]);

it('wants an Idempotency-Key that is a UUID', function (array $headers) {
    $this->postJson('/api/v1/orders', orderBody(), $headers)->assertUnprocessable()->assertJsonValidationErrors('idempotency_key');
})->with([[[]], [['Idempotency-Key' => 'abc']]]);

it('keeps plain text, without what hides or turns it around', function () {
    order(['customer_name' => " <b>Sam</b>\u{202E}\n Ali\u{0007} ", 'phone' => '٠٥٩٩ ١٢٣٤٥٦'])->assertCreated();

    expect(Order::query()->sole()->customer_name)->toBe('<b>Sam</b> Ali')->and(Order::query()->sole()->phone)->toBe('0599123456');
});

/** A different orderer each time, so that only the address's limits are in play. */
function phoneNumber(int $i): string
{
    return '05990000'.str_pad((string) $i, 2, '0', STR_PAD_LEFT);
}

function refusedInArabic($response): void
{
    $response->assertTooManyRequests()->assertHeader('Retry-After')->assertJsonPath('code', 'too_many_requests')
        ->assertJsonPath('message', 'محاولات كثيرة. حاول لاحقاً.');
    expect((int) $response->headers->get('Retry-After'))->toBeGreaterThan(0)->toBeLessThanOrEqual(600);
}

it('allows sixty requests of any kind from one address', function () {
    foreach (range(1, 60) as $i) {
        order(['customer_name' => ''])->assertUnprocessable();
    }

    refusedInArabic(order());
    expect(Order::query()->count())->toBe(0);
});

it('counts as an attempt only a form that is right', function () {
    foreach (range(1, 20) as $i) {
        order(['phone' => '1'])->assertUnprocessable();
    }

    foreach (range(1, 10) as $i) {
        order(['expected_total_agorot' => 1])->assertConflict();
    }

    refusedInArabic(order());
});

it('makes three orders for one phone however it is written', function () {
    foreach (['0599123456', '+970599123456', '00972 599 123 456'] as $phone) {
        order(['phone' => $phone])->assertCreated();
    }

    refusedInArabic(order(['phone' => '٠٥٩٩١٢٣٤٥٦']));
    order(['phone' => phoneNumber(1)])->assertCreated();
    expect(Order::query()->count())->toBe(4);
});

it('makes ten orders from one address, counting neither failures nor repeats', function () {
    // The attempts limit is as low, and would answer first.
    config(['orders.attempts_per_ten_minutes' => 100]);
    $key = (string) Str::uuid();
    order(['phone' => phoneNumber(1)], $key)->assertCreated();
    order(['expected_total_agorot' => 1])->assertConflict();
    order(['phone' => phoneNumber(1)], $key)->assertOk();

    foreach (range(2, 10) as $i) {
        order(['phone' => phoneNumber($i)])->assertCreated();
    }

    refusedInArabic(order(['phone' => phoneNumber(11)]));
    expect(Order::query()->count())->toBe(10);
});

it('does not count against the address an order the phone\'s limit refused', function () {
    config(['orders.attempts_per_ten_minutes' => 100, 'orders.placed_per_ten_minutes' => 4]);

    foreach (range(1, 3) as $i) {
        order()->assertCreated();
    }

    order()->assertTooManyRequests();
    order(['phone' => phoneNumber(1)])->assertCreated();
});

it('refuses in English to who asks in English', function () {
    foreach (range(1, 3) as $i) {
        order()->assertCreated();
    }

    $this->postJson('/api/v1/orders', orderBody(), ['Idempotency-Key' => (string) Str::uuid(), 'Accept-Language' => 'en'])
        ->assertTooManyRequests()->assertJsonPath('message', 'Too many attempts. Try again later.');
});

it('numbers from 1 each year of the shop\'s calendar', function () {
    // 21:30 UTC on 31 December is still 2026 in Hebron; 22:30 is already 2027.
    $this->travelTo('2026-12-31 21:30:00');
    expect(OrderNumbers::next())->toBe('AURA-2026-000001')->and(OrderNumbers::next())->toBe('AURA-2026-000002');

    $this->travelTo('2026-12-31 22:30:00');
    expect(OrderNumbers::next())->toBe('AURA-2027-000001');
});

it('makes a second connection wait for the number', function () {
    config(['database.connections.second' => config('database.connections.'.config('database.default'))]);
    DB::connection('second')->statement('SET SESSION innodb_lock_wait_timeout = 1');

    // This test runs inside a transaction, so the year's row stays locked.
    OrderNumbers::next();

    try {
        expect(fn () => OrderNumbers::next('second'))->toThrow(QueryException::class, 'Lock wait timeout');
    } finally {
        DB::purge('second');
        RateLimiter::clear('orders');
    }
});
