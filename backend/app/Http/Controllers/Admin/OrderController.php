<?php

namespace App\Http\Controllers\Admin;

use App\Enums\NotificationStatus;
use App\Enums\OrderStatus;
use App\Exceptions\OrderConflict;
use App\Http\Controllers\Controller;
use App\Jobs\SendOrderNotification;
use App\Models\Order;
use App\Models\OrderLine;
use App\Models\OrderLineItem;
use App\Models\OrderNotification;
use App\Models\OrderStatusEntry;
use App\Services\Audit;
use App\Services\OrderThumbnails;
use App\Support\PlainText;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

/** The orders in the panel: read, move along, and note. They are never created, edited or deleted here. */
class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Order::class);
        $filters = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:120'],
            'status' => ['sometimes', 'nullable', Rule::enum(OrderStatus::class)],
            'from' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'notification' => ['sometimes', 'nullable', Rule::enum(NotificationStatus::class)],
        ]);

        $query = Order::query()->with('latestNotification');

        // By each order's latest notification.
        if ($filters['notification'] ?? null) {
            $query->whereIn('id', OrderNotification::query()->select('order_id')
                ->whereIn('id', OrderNotification::query()->selectRaw('max(id)')->groupBy('order_id'))
                ->where('status', $filters['notification']));
        }

        if (($search = trim((string) ($filters['search'] ?? ''))) !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($any) use ($like): void {
                foreach (['number', 'customer_name', 'phone', 'recipient_name', 'recipient_phone'] as $column) {
                    $any->orWhere($column, 'like', $like);
                }
            });
        }

        if ($filters['status'] ?? null) {
            $query->where('status', $filters['status']);
        }

        // Whole days on the shop's calendar, compared with the stored UTC times.
        $day = fn (string $date) => Carbon::parse($date, config('orders.timezone'));

        if ($filters['from'] ?? null) {
            $query->where('created_at', '>=', $day($filters['from'])->startOfDay()->utc());
        }

        if ($filters['to'] ?? null) {
            $query->where('created_at', '<=', $day($filters['to'])->endOfDay()->utc());
        }

        $page = $query->orderByDesc('id')->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => array_map(fn (Order $order) => $this->summary($order), $page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        Gate::authorize('view', Order::class);

        return $this->respond(Order::query()->findOrFail($id));
    }

    public function status(Request $request, int $id): JsonResponse
    {
        Gate::authorize('update', Order::class);
        $request->merge(['note' => PlainText::block($request->input('note'))]);
        $data = $request->validate([
            // What the screen showed: a change made meanwhile by someone else is not overwritten.
            'from' => ['required', Rule::enum(OrderStatus::class)],
            'status' => ['required', Rule::enum(OrderStatus::class)],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $order = DB::transaction(function () use ($id, $data): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($id);
            $current = $order->status;
            $next = OrderStatus::from($data['status']);
            $note = ($data['note'] ?? '') === '' ? null : $data['note'];

            if ($current !== OrderStatus::from($data['from'])) {
                throw new OrderConflict('stale_status');
            }

            $forward = $next === $current->next()
                || ($next === OrderStatus::Cancelled && ! in_array($current, [OrderStatus::Delivered, OrderStatus::Cancelled], true));

            if (! $forward) {
                $back = $current === OrderStatus::Cancelled ? $this->beforeCancelling($order) : $current->previous();

                if ($next !== $back) {
                    throw new OrderConflict('transition_not_allowed');
                }

                Gate::authorize('goBack', Order::class);

                if ($note === null) {
                    throw ValidationException::withMessages(['note' => __('checkout.note_required')]);
                }
            }

            $order->update(['status' => $next]);
            $order->history()->create(['from_status' => $current->value, 'to_status' => $next->value, 'user_id' => auth()->id(), 'note' => $note]);
            Audit::record('order.status', $order, ['from' => $current->value, 'to' => $next->value]);

            return $order;
        }, 3);

        return $this->respond($order);
    }

    /** An internal note, kept in the history; the customer never sees it. */
    public function note(Request $request, int $id): JsonResponse
    {
        Gate::authorize('update', Order::class);
        $request->merge(['note' => PlainText::block($request->input('note'))]);
        $data = $request->validate(['note' => ['required', 'string', 'max:500']]);

        $order = DB::transaction(function () use ($id, $data): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($id);
            $order->history()->create(['from_status' => $order->status->value, 'to_status' => $order->status->value, 'user_id' => auth()->id(), 'note' => $data['note']]);

            return $order;
        });

        return $this->respond($order, 201);
    }

    /** Queues the notification again, as a new row: what happened before stays in the list. */
    public function resend(int $id): JsonResponse
    {
        Gate::authorize('update', Order::class);

        $notification = DB::transaction(function () use ($id): OrderNotification {
            // Locked, so two presses at once make one.
            $order = Order::query()->lockForUpdate()->findOrFail($id);

            if ($order->latestNotification()->first()?->status === NotificationStatus::Pending) {
                throw new OrderConflict('notification_pending');
            }

            $key = "order-resend|{$order->id}";

            if (RateLimiter::increment($key, 600) > config('order_notifications.resends_per_ten_minutes')) {
                $wait = RateLimiter::availableIn($key);

                throw new TooManyRequestsHttpException($wait, headers: ['Retry-After' => (string) $wait]);
            }

            $notification = OrderNotification::waiting($order);
            Audit::record('order.notification_resent', $order);

            return $notification;
        });

        SendOrderNotification::dispatch($notification->id);

        return new JsonResponse(['data' => $this->notification($notification)], 202);
    }

    /** @return array<string, mixed> */
    private function notification(OrderNotification $notification): array
    {
        return [
            'status' => $notification->status->value,
            'channel' => $notification->channel,
            'attempts' => $notification->attempts,
            // The panel is Arabic: the code is said in Arabic whatever the browser asks for.
            'error' => $notification->error === null ? null : __("admin.notification.{$notification->error}", [], 'ar'),
            'sent_at' => $notification->sent_at?->toIso8601String(),
            'created_at' => $notification->created_at->toIso8601String(),
        ];
    }

    private function beforeCancelling(Order $order): ?OrderStatus
    {
        $entry = $order->history()->reorder()->orderByDesc('id')
            ->where('to_status', OrderStatus::Cancelled->value)->where('from_status', '!=', OrderStatus::Cancelled->value)->first();

        return $entry?->from_status === null ? null : OrderStatus::from($entry->from_status);
    }

    /** @return array<string, mixed> */
    private function summary(Order $order): array
    {
        return [
            'id' => $order->id,
            'number' => $order->number,
            'status' => $order->status->value,
            'customer_name' => $order->customer_name,
            'phone' => $order->phone,
            'area_name' => $order->area_name,
            'total_agorot' => $order->total_agorot,
            'created_at' => $order->created_at->toIso8601String(),
            // Null for orders made before notifications.
            'notification_status' => $order->latestNotification?->status->value,
        ];
    }

    private function respond(Order $order, int $status = 200): JsonResponse
    {
        $order->load(['lines.items', 'history.user', 'latestNotification', 'notifications']);

        return new JsonResponse(['data' => [
            ...$this->summary($order),
            ...$order->only(['recipient_name', 'recipient_phone', 'address', 'notes', 'lang', 'subtotal_agorot', 'delivery_fee_agorot', 'payment_method']),
            'preferred_delivery_date' => $order->preferred_delivery_date?->toDateString(),
            'lines' => $order->lines->map(fn (OrderLine $line) => $this->line($line))->all(),
            'history' => $order->history->map(fn (OrderStatusEntry $entry) => [
                'from' => $entry->from_status,
                'to' => $entry->to_status,
                'user' => $entry->user?->name,
                'note' => $entry->note,
                'at' => $entry->created_at->toIso8601String(),
            ])->all(),
            'notifications' => $order->notifications->map(fn (OrderNotification $n) => $this->notification($n))->all(),
        ]], $status);
    }

    /** @return array<string, mixed> */
    private function line(OrderLine $line): array
    {
        $card = $line->snapshot['card'] ?? null;

        return [
            ...$line->only(['type', 'name', 'unit_price_agorot', 'qty', 'line_total_agorot']),
            'thumbnail' => OrderThumbnails::url($line->thumbnail_path),
            'packaging_price_agorot' => $line->snapshot['packaging_price_agorot'] ?? null,
            'contents' => $line->snapshot['contents'] ?? [],
            'items' => $line->items->map(fn (OrderLineItem $item) => [
                ...$item->only(['name', 'unit_price_agorot', 'slots', 'qty']),
                'thumbnail' => OrderThumbnails::url($item->thumbnail_path),
            ])->all(),
            'card' => $card === null ? null : [
                'style' => $card['style'],
                'price_agorot' => $card['price_agorot'],
                'thumbnail' => OrderThumbnails::url($card['thumbnail_path']),
                'to' => $line->card_to ?? '',
                'from' => $line->card_from ?? '',
                'message' => $line->card_message ?? '',
            ],
        ];
    }
}
