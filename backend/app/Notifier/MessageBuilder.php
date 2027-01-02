<?php

namespace App\Notifier;

use App\Models\Order;
use App\Models\OrderLine;
use App\Models\OrderLineItem;

/**
 * The owner's message, in Arabic, from what the order froze. Staff notes are never part of it. The brief one names
 * nobody: no name, phone, address or card text.
 */
final class MessageBuilder
{
    public static function for(Order $order, string $detail): OrderMessage
    {
        $base = rtrim((string) config('order_notifications.panel_url'), '/');
        $url = $base === '' ? null : "{$base}/admin/orders/{$order->id}";
        $date = $order->created_at->copy()->setTimezone(config('orders.timezone'))->format('Y-m-d H:i');
        $head = ["طلب جديد {$order->number}", "التاريخ: {$date}"];

        $body = $detail === 'full' ? self::full($order) : [
            'الإجمالي: '.self::money($order->total_agorot),
            'عدد الأسطر: '.$order->lines()->count(),
            'المنطقة: '.$order->area_name['ar'],
        ];

        $text = implode("\n", [...$head, ...$body, ...($url ? ['', $url] : [])]);

        return new OrderMessage($order->number, $order->total_agorot, $url, $text);
    }

    /** @return list<string> */
    private static function full(Order $order): array
    {
        $lines = [
            '',
            "الطالب: {$order->customer_name} - {$order->phone}",
            "المستلم: {$order->recipient_name} - {$order->recipient_phone}",
            'المنطقة: '.$order->area_name['ar'],
            "العنوان: {$order->address}",
        ];

        if ($order->preferred_delivery_date) {
            $lines[] = 'موعد مفضّل: '.$order->preferred_delivery_date->format('Y-m-d');
        }

        if ($order->notes) {
            $lines[] = "ملاحظات الزبون: {$order->notes}";
        }

        foreach ($order->lines()->with('items')->get() as $index => $line) {
            /** @var OrderLine $line */
            $lines[] = '';
            $lines[] = ($index + 1).") {$line->name['ar']} × {$line->qty} = ".self::money($line->line_total_agorot);

            foreach ($line->snapshot['contents'] ?? [] as $content) {
                $lines[] = "- {$content['ar']}";
            }

            foreach ($line->items as $item) {
                /** @var OrderLineItem $item */
                $lines[] = "- {$item->name['ar']} × {$item->qty}";
            }

            if ($card = $line->snapshot['card'] ?? null) {
                $lines[] = "البطاقة: {$card['style']['ar']}";

                foreach (['إلى' => $line->card_to, 'من' => $line->card_from, 'الرسالة' => $line->card_message] as $label => $value) {
                    if ($value) {
                        $lines[] = "{$label}: {$value}";
                    }
                }
            }
        }

        return [
            ...$lines,
            '',
            'المجموع الفرعي: '.self::money($order->subtotal_agorot),
            'التوصيل: '.self::money($order->delivery_fee_agorot),
            'الإجمالي: '.self::money($order->total_agorot),
            'الدفع عند الاستلام',
        ];
    }

    private static function money(int $agorot): string
    {
        return number_format($agorot / 100, 2, '.', '').' ₪';
    }
}
