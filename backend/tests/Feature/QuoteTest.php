<?php

use App\Models\BoxItem;
use App\Models\DeliveryArea;
use App\Models\Product;

function productLine(string $slug = 'oud-evening', int $qty = 1): array
{
    return ['type' => 'product', 'product' => $slug, 'qty' => $qty];
}

/** 40 + 4 × 58 + 15 = 287.00 */
function boxLine(array $changes = []): array
{
    return [...['type' => 'custom_box', 'qty' => 1, 'packaging' => 'plum-petite', 'items' => [['item' => 'dates', 'qty' => 4]], 'card' => ['style' => 'plum', 'to' => 'Noor', 'from' => '', 'message' => 'hi']], ...$changes];
}

function priceOf(string $slug): int
{
    return Product::query()->where('slug', $slug)->sole()->price_agorot;
}

function area(int $fee = 2500): int
{
    $area = DeliveryArea::query()->firstOrFail();
    $area->update(['fee_agorot' => $fee]);

    return $area->id;
}

it('prices a cart from the stored prices and ignores any sent', function () {
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 10000]);

    $this->postJson('/api/v1/quotes', ['lines' => [[...productLine(qty: 2), 'unit_price_agorot' => 1, 'price' => 1], boxLine()], 'area_id' => area(3000), 'total_agorot' => 1])
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonPath('data.lines.0', ['type' => 'product', 'name' => Product::query()->where('slug', 'oud-evening')->sole()->getTranslations('name'), 'unit_price_agorot' => 10000, 'qty' => 2, 'line_total_agorot' => 20000])
        ->assertJsonPath('data.lines.1.type', 'custom_box')
        ->assertJsonPath('data.lines.1.name.en', 'The Petite')
        ->assertJsonPath('data.lines.1.unit_price_agorot', 28700)
        ->assertJsonPath('data.subtotal_agorot', 48700)
        ->assertJsonPath('data.delivery_fee_agorot', 3000)
        ->assertJsonPath('data.total_agorot', 51700);
});

// A ready-made box saved in a cart keeps the price it was added with (Issue #165): the server's answer is the new one.
it('answers today\'s price for a ready-made box whose price changed after it was added', function () {
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 10000]);
    $this->postJson('/api/v1/quotes', ['lines' => [productLine()]])->assertJsonPath('data.lines.0.unit_price_agorot', 10000);

    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 12500]);

    $this->postJson('/api/v1/quotes', ['lines' => [productLine()]])
        ->assertJsonPath('data.lines.0.unit_price_agorot', 12500)
        ->assertJsonPath('data.total_agorot', 12500);
});

it('leaves the fee open without an area and drops it from the threshold on', function () {
    Product::query()->where('slug', 'oud-evening')->update(['price_agorot' => 25000]);

    $this->postJson('/api/v1/quotes', ['lines' => [productLine()]])
        ->assertJsonPath('data.delivery_fee_agorot', null)->assertJsonPath('data.total_agorot', 25000);
    $this->postJson('/api/v1/quotes', ['lines' => [productLine(qty: 2)]])
        ->assertJsonPath('data.delivery_fee_agorot', 0)->assertJsonPath('data.total_agorot', 50000);
    $this->postJson('/api/v1/quotes', ['lines' => [productLine(qty: 2)], 'area_id' => area(4000)])
        ->assertJsonPath('data.delivery_fee_agorot', 0);
});

it('says which line is no longer offered and why', function () {
    Product::query()->where('slug', 'oud-evening')->update(['is_available' => false]);
    Product::query()->where('slug', 'silk-cacao')->update(['is_visible' => false]);
    BoxItem::query()->where('slug', 'dates')->update(['is_available' => false]);
    $area = DeliveryArea::query()->firstOrFail();
    $area->update(['is_active' => false]);

    $this->postJson('/api/v1/quotes', ['lines' => [productLine(), productLine('silk-cacao'), boxLine()], 'area_id' => $area->id])
        ->assertUnprocessable()
        ->assertJsonPath('code', 'validation_failed')
        ->assertJsonPath('problems', [
            ['line' => 0, 'field' => 'lines.0.product', 'reason' => 'product_unavailable'],
            ['line' => 1, 'field' => 'lines.1.product', 'reason' => 'product_gone'],
            ['line' => 2, 'field' => 'lines.2.items.0.item', 'reason' => 'item_unavailable'],
            ['line' => null, 'field' => 'area_id', 'reason' => 'area_gone'],
        ])
        ->assertJsonStructure(['errors' => ['lines.0.product', 'area_id']]);
});

it('speaks the visitor\'s language', function (string $language, string $message) {
    $this->postJson('/api/v1/quotes', ['lines' => [productLine('no-such-box')]], ['Accept-Language' => $language])
        ->assertJsonPath('errors', ['lines.0.product' => [$message]]);
})->with([['en-GB,en;q=0.9', 'This box is no longer offered.'], ['ar', 'هذا الصندوق لم يعد معروضاً.'], ['fr', 'هذا الصندوق لم يعد معروضاً.']]);

it('refuses a badly formed cart', function (array $body, string $field) {
    $this->postJson('/api/v1/quotes', $body)->assertUnprocessable()->assertJsonValidationErrors($field)->assertJsonMissingPath('problems');
})->with([
    'no lines' => [['lines' => []], 'lines'],
    'too many lines' => [['lines' => array_fill(0, 31, productLine())], 'lines'],
    'not a list' => [['lines' => ['a' => productLine()]], 'lines'],
    'unknown type' => [['lines' => [['type' => 'gift', 'qty' => 1]]], 'lines.0.type'],
    'no quantity' => [['lines' => [['type' => 'product', 'product' => 'oud-evening']]], 'lines.0.qty'],
    'zero' => [['lines' => [productLine(qty: 0)]], 'lines.0.qty'],
    'a hundred' => [['lines' => [productLine(qty: 100)]], 'lines.0.qty'],
    'no box card' => [['lines' => [boxLine(['card' => null])]], 'lines.0.card'],
    'no pieces' => [['lines' => [boxLine(['items' => []])]], 'lines.0.items'],
    'a piece twice' => [['lines' => [boxLine(['items' => [['item' => 'dates', 'qty' => 2], ['item' => 'dates', 'qty' => 2]]])]], 'lines.0.items'],
    'a long message' => [['lines' => [boxLine(['card' => ['style' => 'plum', 'message' => str_repeat('م', 241)]])]], 'lines.0.card.message'],
    'a text area' => [['lines' => [productLine()], 'area_id' => 'nablus'], 'area_id'],
]);

it('takes the same piece in two different boxes', function () {
    $this->postJson('/api/v1/quotes', ['lines' => [boxLine(), boxLine()]])->assertOk();
});

it('refuses a body over 32 KB', function () {
    $this->postJson('/api/v1/quotes', ['lines' => [productLine()], 'padding' => str_repeat('a', 33000)], ['Accept-Language' => 'en'])
        ->assertStatus(413)->assertExactJson(['message' => 'The request is too large.', 'code' => 'payload_too_large']);
});

it('allows 30 quotes a minute from one address', function () {
    foreach (range(1, 30) as $i) {
        $this->postJson('/api/v1/quotes', ['lines' => [productLine()]])->assertOk();
    }

    $this->postJson('/api/v1/quotes', ['lines' => [productLine()]])->assertTooManyRequests()->assertHeader('Retry-After');
});
