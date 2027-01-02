<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Events\OrderPlaced;
use App\Exceptions\OrderConflict;
use App\Exceptions\PriceChanged;
use App\Models\Order;
use App\Models\OrderNotification;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

/**
 * Turns a validated order into a saved one, once. The same Idempotency-Key answers with the order it made; with
 * another body it is refused.
 */
final class PlaceOrder
{
    /**
     * @param  array<string, mixed>  $data  The validated OrderRequest.
     * @return array{order: Order, created: bool}
     */
    public static function place(array $data, string $address): array
    {
        // Only forms that passed validation reach this.
        self::take([['orders-attempts|'.$address, config('orders.attempts_per_ten_minutes')]]);

        $key = strtolower($data['idempotency_key']);
        $hash = self::fingerprint(Arr::except($data, ['idempotency_key']));

        if ($existing = self::existing($key, $hash)) {
            return ['order' => $existing, 'created' => false];
        }

        $quote = Pricing::quote($data['lines'], (int) $data['area_id']);

        if ($quote['total_agorot'] !== (int) $data['expected_total_agorot']) {
            throw new PriceChanged(Pricing::answer($quote));
        }

        // Copied before the transaction, so the year's number is locked for as short as possible.
        $lines = self::snapshots($data['lines'], $quote['lines']);
        // Taken before saving, so that orders sent at once cannot slip past together.
        $limits = [
            ['orders-placed|'.$address, config('orders.placed_per_ten_minutes')],
            ['orders-placed-phone|'.hash('sha256', self::samePhone($data['phone'])), config('orders.placed_per_phone_per_ten_minutes')],
        ];
        self::take($limits);

        try {
            $order = DB::transaction(function () use ($data, $key, $hash, $quote, $lines): Order {
                $area = $quote['area'];
                assert($area !== null);

                $order = Order::create([
                    'number' => OrderNumbers::next(),
                    'idempotency_key' => $key,
                    'request_hash' => $hash,
                    'status' => OrderStatus::New,
                    ...Arr::only($data, ['customer_name', 'phone', 'recipient_name', 'recipient_phone', 'address', 'lang']),
                    'preferred_delivery_date' => $data['preferred_delivery_date'] ?? null,
                    'notes' => $data['notes'] ?? null,
                    'area_id' => $area->id,
                    'area_name' => $area->texts(),
                    'subtotal_agorot' => $quote['subtotal_agorot'],
                    'delivery_fee_agorot' => (int) $quote['delivery_fee_agorot'],
                    'total_agorot' => $quote['total_agorot'],
                ]);

                foreach ($lines as ['line' => $line, 'items' => $items]) {
                    $order->lines()->create($line)->items()->createMany($items);
                }

                $order->history()->create(['to_status' => OrderStatus::New->value]);
                OrderNotification::waiting($order);

                return $order;
            }, 3);
        } catch (UniqueConstraintViolationException $e) {
            self::giveBack($limits);

            // The same key sent twice at once: the other one made the order.
            return ['order' => self::existing($key, $hash) ?? throw $e, 'created' => false];
        } catch (\Throwable $e) {
            self::giveBack($limits);

            throw $e;
        }

        event(new OrderPlaced($order));

        return ['order' => $order, 'created' => true];
    }

    /**
     * Counts one more against each limit, or against none of them: a refusal with the wait of the full one.
     *
     * @param  list<array{string, int}>  $limits  Key and maximum in ten minutes.
     */
    private static function take(array $limits): void
    {
        foreach ($limits as $index => [$key, $maximum]) {
            if (RateLimiter::increment($key, 600) > $maximum) {
                self::giveBack(array_slice($limits, 0, $index + 1));
                $wait = RateLimiter::availableIn($key);

                throw new TooManyRequestsHttpException($wait, headers: ['Retry-After' => (string) $wait]);
            }
        }
    }

    /** @param  list<array{string, int}>  $limits */
    private static function giveBack(array $limits): void
    {
        foreach ($limits as [$key]) {
            RateLimiter::decrement($key, 600);
        }
    }

    /** One number however it is written: 0599…, +970599… and 00972599… are the same phone. */
    private static function samePhone(string $phone): string
    {
        $digits = (string) preg_replace('/^00/', '', ltrim($phone, '+'));

        return preg_match('/^97[02]0*([0-9]{8,9})$/', $digits, $match) ? '0'.$match[1] : $digits;
    }

    private static function existing(string $key, string $hash): ?Order
    {
        $order = Order::query()->where('idempotency_key', $key)->first();

        if ($order && ! hash_equals($order->request_hash, $hash)) {
            throw new OrderConflict('idempotency_conflict');
        }

        return $order;
    }

    /** The same order sent with its keys in another order is the same order. */
    private static function fingerprint(mixed $data): string
    {
        $sort = function (mixed $value) use (&$sort): mixed {
            if (! is_array($value)) {
                return $value;
            }

            if (! array_is_list($value)) {
                ksort($value);
            }

            return array_map($sort, $value);
        };

        return hash('sha256', (string) json_encode($sort($data), JSON_UNESCAPED_UNICODE));
    }

    /**
     * What each line keeps. Without a problem the priced lines are the sent ones, in the same order.
     *
     * @param  list<array<string, mixed>>  $sent
     * @param  list<array<string, mixed>>  $priced
     * @return list<array{line: array<string, mixed>, items: list<array<string, mixed>>}>
     */
    private static function snapshots(array $sent, array $priced): array
    {
        $lines = [];

        foreach ($priced as $index => $line) {
            $row = Arr::only($line, ['type', 'name', 'unit_price_agorot', 'qty', 'line_total_agorot']);
            $items = [];

            if ($product = $line['product']) {
                $row['product_id'] = $product->id;
                $row['thumbnail_path'] = OrderThumbnails::copy($product, ProductImages::GALLERY, 'w116');
                $row['snapshot'] = ['contents' => $product->contents ?? []];
            } else {
                ['packaging' => $packaging, 'card_style' => $style, 'items' => $chosen] = $line['box'];
                $card = $sent[$index]['card'];

                $row['packaging_id'] = $packaging->id;
                $row['card_style_id'] = $style->id;
                $row['thumbnail_path'] = OrderThumbnails::copy($packaging, 'image', BuilderImages::conversion(360));
                $row['snapshot'] = [
                    'packaging_price_agorot' => $packaging->price_agorot,
                    'card' => [
                        'style' => $style->texts('name'),
                        'price_agorot' => $style->price_agorot,
                        'thumbnail_path' => OrderThumbnails::copy($style, 'preview', BuilderImages::conversion(640)),
                    ],
                ];
                $row['card_to'] = $card['to'] ?? '';
                $row['card_from'] = $card['from'] ?? '';
                $row['card_message'] = $card['message'] ?? '';

                foreach ($chosen as ['item' => $item, 'qty' => $qty]) {
                    $items[] = [
                        'box_item_id' => $item->id,
                        'name' => $item->texts('name'),
                        'unit_price_agorot' => $item->price_agorot,
                        'slots' => $item->slots,
                        'qty' => $qty,
                        'thumbnail_path' => OrderThumbnails::copy($item, 'image', BuilderImages::conversion(480)),
                    ];
                }
            }

            $lines[] = ['line' => $row, 'items' => $items];
        }

        return $lines;
    }
}
