<?php

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\CustomBox;
use Illuminate\Validation\ValidationException;

function option(string $model, string $slug): int
{
    // Deleted ones too: a test asks for one.
    return $model::withTrashed()->where('slug', $slug)->sole()->id;
}

/** @param array<string, int> $pieces */
function priceBox(string $packaging, array $pieces, string $card = 'cream'): array
{
    $lines = [];

    foreach ($pieces as $slug => $qty) {
        $lines[] = ['id' => option(BoxItem::class, $slug), 'qty' => $qty];
    }

    return CustomBox::price(option(Packaging::class, $packaging), $lines, option(CardStyle::class, $card));
}

/** The fields the box was refused for; empty when it was accepted. */
function refused(Closure $choose): array
{
    try {
        $choose();
    } catch (ValidationException $e) {
        return array_keys($e->errors());
    }

    return [];
}

it('prices a full box from the stored prices', function () {
    // 40 + 2 × 58 + 2 × 45 + 15
    expect(priceBox('plum-petite', ['dates' => 2, 'chocolate' => 2], 'plum')['unit_price_agorot'])->toBe(26100);
});

it('accepts only a box filled exactly', function (int $qty, array $fields) {
    expect(refused(fn () => priceBox('plum-petite', ['dates' => $qty])))->toBe($fields);
})->with([[3, ['items']], [4, []], [5, ['items']]]);

it('counts slots, not pieces', function () {
    BoxItem::query()->where('slug', 'scarf')->update(['slots' => 3]);

    expect(refused(fn () => priceBox('plum-petite', ['scarf' => 1, 'dates' => 1])))->toBe([])
        ->and(refused(fn () => priceBox('plum-petite', ['scarf' => 1, 'dates' => 3])))->toBe(['items'])
        ->and(refused(fn () => priceBox('plum-petite', ['scarf' => 2])))->toBe(['items']);
});

it('refuses what is not offered', function (string $model, string $slug, array $change, array $fields) {
    $model::query()->where('slug', $slug)->update($change);

    expect(refused(fn () => priceBox('plum-petite', ['dates' => 4])))->toBe($fields);
})->with([
    [Packaging::class, 'plum-petite', ['is_visible' => false], ['packaging_id']],
    [CardStyle::class, 'cream', ['is_visible' => false], ['card_style_id']],
    [BoxItem::class, 'dates', ['is_visible' => false], ['items.0.id']],
    [BoxItem::class, 'dates', ['is_available' => false], ['items.0.id']],
    [Packaging::class, 'plum-petite', ['deleted_at' => '2026-01-01 00:00:00'], ['packaging_id']],
]);

it('refuses a quantity outside 1 to 99', function (int $qty) {
    expect(refused(fn () => priceBox('plum-petite', ['dates' => $qty])))->toBe(['items.0.qty']);
})->with([0, -4, 100]);

it('says why in both languages', function (string $locale, string $message) {
    app()->setLocale($locale);

    expect(fn () => priceBox('plum-petite', ['dates' => 3]))->toThrow(ValidationException::class, $message);
})->with([['ar', 'المختار 3 من 4'], ['en', '3 of 4 chosen']]);
