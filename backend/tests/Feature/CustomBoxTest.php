<?php

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\CustomBox;

/** @param array<string, int> $pieces */
function priceBox(string $packaging, array $pieces, string $card = 'cream'): array
{
    $lines = [];

    foreach ($pieces as $slug => $qty) {
        $lines[] = ['item' => $slug, 'qty' => $qty];
    }

    return CustomBox::check($packaging, $lines, $card);
}

/** @return array<string, string> What was wrong, as field => reason; empty when the box was accepted. */
function refused(Closure $choose): array
{
    return array_column($choose()['problems'], 'reason', 'field');
}

it('prices a full box from the stored prices', function () {
    // 40 + 2 × 58 + 2 × 45 + 15
    expect(priceBox('plum-petite', ['dates' => 2, 'chocolate' => 2], 'plum')['box']['unit_price_agorot'])->toBe(26100);
});

it('accepts only a box filled exactly', function (int $qty, array $problems) {
    expect(refused(fn () => priceBox('plum-petite', ['dates' => $qty])))->toBe($problems);
})->with([[3, ['items' => 'capacity']], [4, []], [5, ['items' => 'capacity']]]);

it('counts slots, not pieces', function () {
    BoxItem::query()->where('slug', 'scarf')->update(['slots' => 3]);

    expect(refused(fn () => priceBox('plum-petite', ['scarf' => 1, 'dates' => 1])))->toBe([])
        ->and(refused(fn () => priceBox('plum-petite', ['scarf' => 1, 'dates' => 3])))->toBe(['items' => 'capacity'])
        ->and(refused(fn () => priceBox('plum-petite', ['scarf' => 2])))->toBe(['items' => 'capacity']);
});

it('says what is not offered and where', function (string $model, string $slug, array $change, array $problems) {
    $model::query()->where('slug', $slug)->update($change);

    expect(refused(fn () => priceBox('plum-petite', ['dates' => 4])))->toBe($problems);
})->with([
    [Packaging::class, 'plum-petite', ['is_visible' => false], ['packaging' => 'packaging_gone']],
    [CardStyle::class, 'cream', ['is_visible' => false], ['card.style' => 'card_style_gone']],
    [BoxItem::class, 'dates', ['is_visible' => false], ['items.0.item' => 'item_gone']],
    [BoxItem::class, 'dates', ['is_available' => false], ['items.0.item' => 'item_unavailable']],
    [Packaging::class, 'plum-petite', ['deleted_at' => '2026-01-01 00:00:00'], ['packaging' => 'packaging_gone']],
]);

it('reports every problem at once', function () {
    BoxItem::query()->whereIn('slug', ['dates', 'oud'])->update(['is_visible' => false]);
    CardStyle::query()->where('slug', 'cream')->update(['is_visible' => false]);

    expect(refused(fn () => priceBox('plum-petite', ['dates' => 2, 'oud' => 2])))
        ->toBe(['items.0.item' => 'item_gone', 'items.1.item' => 'item_gone', 'card.style' => 'card_style_gone']);
});
