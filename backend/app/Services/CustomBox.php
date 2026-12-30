<?php

namespace App\Services;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;

/**
 * The server's rule for a custom box: everything chosen is offered, the pieces fill the packaging exactly
 * (sum of slots × quantity = capacity), and the price is computed here, never taken from the client.
 * Quotes and orders use it. Options are named by their slugs.
 */
final class CustomBox
{
    /**
     * Everything wrong with the box is reported at once. The capacity is checked only when every piece is known.
     *
     * @param  list<array{item: string, qty: int}>  $lines
     * @return array{problems: list<array{field: string, reason: string, values: array<string, int>}>, box: array{packaging: Packaging, card_style: CardStyle, items: list<array{item: BoxItem, qty: int}>, unit_price_agorot: int}|null}
     */
    public static function check(string $packagingSlug, array $lines, string $cardStyleSlug): array
    {
        $packaging = Packaging::query()->where('is_visible', true)->where('slug', $packagingSlug)->first();
        $style = CardStyle::query()->where('is_visible', true)->where('slug', $cardStyleSlug)->first();
        $known = BoxItem::query()->where('is_visible', true)->whereIn('slug', array_column($lines, 'item'))->get()->keyBy('slug');

        $problems = [];
        $problem = function (string $field, string $reason, array $values = []) use (&$problems): void {
            $problems[] = ['field' => $field, 'reason' => $reason, 'values' => $values];
        };

        if (! $packaging) {
            $problem('packaging', 'packaging_gone');
        }

        $items = [];
        $slots = 0;
        $total = 0;

        foreach ($lines as $index => ['item' => $slug, 'qty' => $qty]) {
            $item = $known->get($slug);

            if (! $item) {
                $problem("items.{$index}.item", 'item_gone');
            } elseif (! $item->is_available) {
                $problem("items.{$index}.item", 'item_unavailable');
            } else {
                $items[] = ['item' => $item, 'qty' => $qty];
                $slots += $item->slots * $qty;
                $total += $item->price_agorot * $qty;
            }
        }

        if ($packaging && count($items) === count($lines) && $slots !== $packaging->capacity) {
            $problem('items', 'capacity', ['slots' => $slots, 'capacity' => $packaging->capacity]);
        }

        if (! $style) {
            $problem('card.style', 'card_style_gone');
        }

        $box = $problems === [] && $packaging && $style
            ? ['packaging' => $packaging, 'card_style' => $style, 'items' => $items, 'unit_price_agorot' => $packaging->price_agorot + $style->price_agorot + $total]
            : null;

        return ['problems' => $problems, 'box' => $box];
    }
}
