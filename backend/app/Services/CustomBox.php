<?php

namespace App\Services;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Validation\ValidationException;

/**
 * The server's rule for a custom box: everything chosen is offered, the pieces fill the packaging exactly
 * (sum of slots × quantity = capacity), and the price is computed here, never taken from the client.
 * Quotes and orders use it.
 */
final class CustomBox
{
    /**
     * @param  list<array{id: int, qty: int}>  $lines
     * @return array{packaging: Packaging, card_style: CardStyle, items: list<array{item: BoxItem, qty: int}>, unit_price_agorot: int}
     */
    public static function price(int $packagingId, array $lines, int $cardStyleId): array
    {
        $packaging = Packaging::query()->where('is_visible', true)->find($packagingId)
            ?? self::refuse('packaging_id', 'packaging_gone');
        $style = CardStyle::query()->where('is_visible', true)->find($cardStyleId)
            ?? self::refuse('card_style_id', 'card_style_gone');

        $offered = BoxItem::query()->where('is_visible', true)->where('is_available', true)
            ->findMany(array_column($lines, 'id'))->keyBy('id');
        $items = [];
        $slots = 0;
        $total = $packaging->price_agorot + $style->price_agorot;

        foreach ($lines as $index => ['id' => $id, 'qty' => $qty]) {
            $item = $offered->get($id) ?? self::refuse("items.{$index}.id", 'item_gone');

            if ($qty < 1 || $qty > 99) {
                self::refuse("items.{$index}.qty", 'quantity');
            }

            $items[] = ['item' => $item, 'qty' => $qty];
            $slots += $item->slots * $qty;
            $total += $item->price_agorot * $qty;
        }

        if ($slots !== $packaging->capacity) {
            self::refuse('items', 'capacity', ['slots' => $slots, 'capacity' => $packaging->capacity]);
        }

        return ['packaging' => $packaging, 'card_style' => $style, 'items' => $items, 'unit_price_agorot' => $total];
    }

    /**
     * @param  array<string, int>  $values
     */
    private static function refuse(string $field, string $message, array $values = []): never
    {
        throw ValidationException::withMessages([$field => __('builder.'.$message, $values)]);
    }
}
