<?php

namespace App\Services;

use App\Exceptions\OfferChanged;
use App\Models\DeliveryArea;
use App\Models\Product;
use Illuminate\Support\Arr;

/**
 * What a cart costs today. Only names and quantities are taken from the client; every price, the delivery fee and
 * the totals come from here. Quotes and orders use it.
 */
final class Pricing
{
    /**
     * @param  list<array<string, mixed>>  $lines  The validated lines of the contract's LineInput.
     * @return array{
     *     lines: list<array{type: string, name: array{ar: string, en: string}, unit_price_agorot: int, qty: int, line_total_agorot: int, product: Product|null, box: array<string, mixed>|null}>,
     *     subtotal_agorot: int, delivery_fee_agorot: int|null, total_agorot: int, area: DeliveryArea|null
     * }
     *
     * @throws OfferChanged
     */
    public static function quote(array $lines, ?int $areaId): array
    {
        $products = Product::query()->where('is_visible', true)
            ->whereIn('slug', array_column($lines, 'product'))->get()->keyBy('slug');
        $priced = [];
        $problems = [];
        $problem = function (?int $line, string $field, string $reason, array $values = []) use (&$problems): void {
            $problems[] = ['line' => $line, 'field' => $line === null ? $field : "lines.{$line}.{$field}", 'reason' => $reason, 'message' => (string) __('checkout.'.$reason, $values)];
        };

        foreach ($lines as $index => $line) {
            $qty = (int) $line['qty'];

            if ($line['type'] === 'product') {
                $product = $products->get($line['product']);

                if (! $product) {
                    $problem($index, 'product', 'product_gone');
                } elseif (! $product->is_available) {
                    $problem($index, 'product', 'product_unavailable');
                } else {
                    $priced[] = self::line('product', $product->getTranslations('name'), $product->price_agorot, $qty, $product);
                }

                continue;
            }

            $items = array_map(fn (array $item) => ['item' => (string) $item['item'], 'qty' => (int) $item['qty']], array_values($line['items']));
            ['problems' => $found, 'box' => $box] = CustomBox::check($line['packaging'], $items, $line['card']['style']);

            foreach ($found as $each) {
                $problem($index, $each['field'], $each['reason'], $each['values']);
            }

            if ($box) {
                $priced[] = self::line('custom_box', $box['packaging']->getTranslations('name'), $box['unit_price_agorot'], $qty, box: $box);
            }
        }

        $area = null;

        if ($areaId !== null) {
            $area = DeliveryArea::query()->where('is_active', true)->find($areaId);

            if (! $area) {
                $problem(null, 'area_id', 'area_gone');
            }
        }

        if ($problems !== []) {
            throw new OfferChanged($problems);
        }

        $subtotal = array_sum(array_column($priced, 'line_total_agorot'));
        $threshold = (int) SiteSettings::only(['free_delivery_threshold_agorot'])['free_delivery_threshold_agorot'];
        // Free from the threshold, wherever it goes; otherwise unknown until an area is chosen.
        $fee = $subtotal >= $threshold ? 0 : $area?->fee_agorot;

        return ['lines' => $priced, 'subtotal_agorot' => $subtotal, 'delivery_fee_agorot' => $fee, 'total_agorot' => $subtotal + ($fee ?? 0), 'area' => $area];
    }

    /**
     * A quote as the contract's Quote: without what only the server needs.
     *
     * @param  array<string, mixed>  $quote  As quote() returns it.
     * @return array<string, mixed>
     */
    public static function answer(array $quote): array
    {
        return [
            'lines' => array_map(fn (array $line) => Arr::except($line, ['product', 'box']), $quote['lines']),
            ...Arr::only($quote, ['subtotal_agorot', 'delivery_fee_agorot', 'total_agorot']),
        ];
    }

    /**
     * @param  array<string, string>  $name
     * @param  array<string, mixed>|null  $box
     * @return array{type: string, name: array{ar: string, en: string}, unit_price_agorot: int, qty: int, line_total_agorot: int, product: Product|null, box: array<string, mixed>|null}
     */
    private static function line(string $type, array $name, int $unit, int $qty, ?Product $product = null, ?array $box = null): array
    {
        return [
            'type' => $type,
            'name' => ['ar' => $name['ar'] ?? '', 'en' => $name['en'] ?? ''],
            'unit_price_agorot' => $unit,
            'qty' => $qty,
            'line_total_agorot' => $unit * $qty,
            'product' => $product,
            'box' => $box,
        ];
    }
}
