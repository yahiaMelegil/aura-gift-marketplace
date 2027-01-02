<?php

use App\Enums\NotificationStatus;
use App\Jobs\SendOrderNotification;
use App\Models\AuditLog;
use App\Models\Order;
use App\Models\OrderNotification;
use App\Notifier\MessageBuilder;
use App\Notifier\TelegramNotifier;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Sleep;

// Not a real token: the HTTP client is faked and no test reaches another server.
const FAKE_TOKEN = '123456:FAKE-token-for-tests';

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media', 'order_notifications.panel_url' => 'https://shop.example.test']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
});

function useTelegram(): void
{
    config(['order_notifications.driver' => 'telegram', 'order_notifications.telegram' => ['token' => FAKE_TOKEN, 'chat_id' => '4242']]);
}

/** An order whose notification waits on a faked queue. */
function waitingOrder(array $changes = []): OrderNotification
{
    Queue::fake();
    Cache::flush();
    $total = test()->postJson('/api/v1/quotes', ['lines' => [productLine(), boxLine()], 'area_id' => orderBody()['area_id']])->json('data.total_agorot');
    order(['expected_total_agorot' => $total, ...$changes])->assertCreated();

    return OrderNotification::query()->latest('id')->firstOrFail();
}

function runJob(OrderNotification $notification): SendOrderNotification
{
    $job = (new SendOrderNotification($notification->id))->withFakeQueueInteractions();
    $job->handle();
    $notification->refresh();

    return $job;
}

/** Everything written to the log from here on, as one text. */
function logged(): Closure
{
    $seen = [];
    Log::listen(function ($entry) use (&$seen): void {
        $seen[] = $entry->message.' '.json_encode($entry->context, JSON_UNESCAPED_UNICODE);
    });

    return function () use (&$seen): string {
        return implode("\n", $seen);
    };
}

function telegramOk(): array
{
    return ['api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['message_id' => 77]])];
}

it('saves a waiting row with the order and queues a job that holds its id only', function () {
    $notification = waitingOrder();

    expect($notification->status)->toBe(NotificationStatus::Pending)
        ->and($notification->order_id)->toBe((int) Order::query()->max('id'));
    Queue::assertPushed(SendOrderNotification::class, 1);
    Queue::assertPushed(fn (SendOrderNotification $job) => $job->notificationId === $notification->id
        && ! str_contains(serialize($job), 'ليلى') && ! str_contains(serialize($job), '0599'));
});

it('does not make a second notification when the same order is sent again', function () {
    Queue::fake();
    $key = '6f1f6a52-4c2e-4a43-9d6e-0d5f3b2a9c11';
    $total = test()->postJson('/api/v1/quotes', ['lines' => [productLine(), boxLine()], 'area_id' => orderBody()['area_id']])->json('data.total_agorot');
    order(['expected_total_agorot' => $total], $key)->assertCreated();
    order(['expected_total_agorot' => $total], $key)->assertOk();

    expect(OrderNotification::query()->count())->toBe(1);
    Queue::assertPushed(SendOrderNotification::class, 1);
});

it('still takes the order when the queue cannot be reached', function () {
    config(['queue.default' => 'missing']);
    $total = test()->postJson('/api/v1/quotes', ['lines' => [productLine(), boxLine()], 'area_id' => orderBody()['area_id']])->json('data.total_agorot');

    order(['expected_total_agorot' => $total])->assertCreated();

    expect(OrderNotification::query()->sole()->status)->toBe(NotificationStatus::Pending);
});

it('writes to the log by default, without the message outside a developer\'s computer', function () {
    $notification = waitingOrder();
    $log = logged();
    runJob($notification);

    expect($notification->status)->toBe(NotificationStatus::Sent)
        ->and($notification->channel)->toBe('log')->and($notification->sent_at)->not->toBeNull()
        ->and($log())->toContain($notification->order->number)->not->toContain('الإجمالي');
});

it('fails as not configured in production when no driver is named', function () {
    $notification = waitingOrder();
    $this->app['env'] = 'production';
    $job = runJob($notification);

    expect($notification->status)->toBe(NotificationStatus::Failed)->and($notification->error)->toBe('not_configured');
    $job->assertNotReleased();
});

it('names nobody in the brief message', function () {
    $order = waitingOrder(['notes' => 'قرب البنك'])->order;
    $message = MessageBuilder::for($order, config('order_notifications.detail'));

    expect(config('order_notifications.detail'))->toBe('brief')
        ->and($message->text)->toContain($order->number, number_format($order->total_agorot / 100, 2, '.', '').' ₪', 'عدد الأسطر: 2', $order->area_name['ar'], "https://shop.example.test/admin/orders/{$order->id}")
        ->and($message->text)->not->toContain('ليلى', 'Noor', '0599', '+970599654321', 'الإرسال', 'قرب البنك', 'hi');
});

it('gives the whole invoice only when full is chosen, and never the staff notes', function () {
    $order = waitingOrder(['notes' => 'قرب البنك'])->order;
    $order->history()->create(['from_status' => 'new', 'to_status' => 'new', 'note' => 'سر داخلي']);
    $text = MessageBuilder::for($order, 'full')->text;

    expect($text)->toContain('ليلى', '0599123456', 'Noor', '+970599654321', 'شارع الإرسال', 'قرب البنك', 'Noor', 'hi', 'الدفع عند الاستلام')
        ->not->toContain('سر داخلي');
});

it('sends plain text to Telegram without a link preview', function () {
    useTelegram();
    Http::fake(telegramOk());
    $notification = waitingOrder();
    runJob($notification);

    expect($notification->status)->toBe(NotificationStatus::Sent)
        ->and($notification->channel)->toBe('telegram')->and($notification->provider_message_id)->toBe('77');
    Http::assertSent(fn ($request) => $request->url() === 'https://api.telegram.org/bot'.FAKE_TOKEN.'/sendMessage'
        && $request['chat_id'] === '4242' && $request['link_preview_options'] === ['is_disabled' => true]
        && ! isset($request['parse_mode']) && str_contains($request['text'], $notification->order->number));
});

it('neither stores nor logs the token or the raw error, however the send fails', function (Closure $answer) {
    useTelegram();
    config(['queue.default' => 'database']);
    Http::fake(['api.telegram.org/*' => $answer]);
    $log = logged();
    Cache::flush();
    $total = test()->postJson('/api/v1/quotes', ['lines' => [productLine(), boxLine()], 'area_id' => orderBody()['area_id']])->json('data.total_agorot');
    order(['expected_total_agorot' => $total])->assertCreated();
    $payload = json_encode(DB::table('jobs')->get());

    // A real worker, so that anything it would record is recorded.
    Artisan::call('queue:work', ['--once' => true]);

    $stored = json_encode([DB::table('order_notifications')->get(), DB::table('jobs')->get(), DB::table('failed_jobs')->get(), DB::table('audit_logs')->get()]);
    expect(OrderNotification::query()->sole()->attempts)->toBe(1)
        ->and($payload.$stored.$log())->not->toContain(FAKE_TOKEN, 'FAKE-token', 'raw provider words', 'api.telegram.org')
        ->and(DB::table('failed_jobs')->count())->toBe(0);
})->with([
    'a connection error quoting the address' => [fn () => fn () => throw new ConnectionException('raw provider words for https://api.telegram.org/bot'.FAKE_TOKEN.'/sendMessage')],
    'another error quoting the address' => [fn () => fn () => throw new RuntimeException('raw provider words '.FAKE_TOKEN)],
    'a refusal that repeats the token' => [fn () => fn () => Http::response(['ok' => false, 'description' => 'raw provider words '.FAKE_TOKEN], 401)],
    'a server error that repeats the address' => [fn () => fn () => Http::response('raw provider words https://api.telegram.org/bot'.FAKE_TOKEN, 502)],
]);

it('tries five times, further apart each time, then stops', function () {
    useTelegram();
    Http::fake(['api.telegram.org/*' => Http::response([], 502)]);
    $notification = waitingOrder();

    foreach ([30, 120, 600, 1800] as $index => $wait) {
        $job = runJob($notification);
        $job->assertReleased($wait);
        expect($notification->status)->toBe(NotificationStatus::Pending)->and($notification->attempts)->toBe($index + 1)
            ->and($notification->error)->toBe('provider_error');
    }

    $job = runJob($notification);
    $job->assertNotReleased();
    expect($notification->status)->toBe(NotificationStatus::Failed)->and($notification->attempts)->toBe(5);

    // A job that turns up late does nothing.
    runJob($notification);
    Http::assertSentCount(5);
});

it('waits as long as Telegram asks', function () {
    useTelegram();
    Http::fake(['api.telegram.org/*' => Http::response(['ok' => false, 'parameters' => ['retry_after' => 90]], 429)]);
    $notification = waitingOrder();

    runJob($notification)->assertReleased(90);
    expect($notification->error)->toBe('rate_limited');
});

it('gives up at once on a refusal that cannot change', function (int $status) {
    useTelegram();
    Http::fake(['api.telegram.org/*' => Http::response(['ok' => false], $status)]);
    $notification = waitingOrder();

    runJob($notification)->assertNotReleased();
    expect($notification->status)->toBe(NotificationStatus::Failed)->and($notification->error)->toBe("rejected_{$status}");
})->with([400, 401, 403, 404]);

it('fails without calling anyone when the token or the chat is missing', function (array $telegram) {
    useTelegram();
    config(['order_notifications.telegram' => $telegram]);
    Http::fake();
    $notification = waitingOrder();
    runJob($notification);

    expect($notification->error)->toBe('not_configured');
    Http::assertNothingSent();
})->with([
    'no token' => [['token' => null, 'chat_id' => '4242']],
    'no chat' => [['token' => FAKE_TOKEN, 'chat_id' => null]],
]);

it('does not send a row that another worker is sending', function () {
    useTelegram();
    Http::fake();
    $notification = waitingOrder();
    $lock = Cache::lock("order-notification:{$notification->id}", 90);
    $lock->get();
    runJob($notification);
    $lock->release();

    expect($notification->status)->toBe(NotificationStatus::Pending)->and($notification->attempts)->toBe(0);
    Http::assertNothingSent();
});

it('cuts a long message between lines and continues where it stopped', function () {
    $text = implode("\n", array_fill(0, 100, str_repeat('ب', 99)));
    $parts = TelegramNotifier::parts($text);
    expect($parts)->toHaveCount(3)->and(implode("\n", $parts))->toBe($text)
        ->and(max(array_map(mb_strlen(...), $parts)))->toBeLessThanOrEqual(TelegramNotifier::PART)
        ->and(TelegramNotifier::parts(str_repeat('ب', 8000)))->toHaveCount(3);

    Sleep::fake();
    useTelegram();
    config(['order_notifications.detail' => 'full']);
    $notification = waitingOrder();
    // Thirty pieces of a long name make the invoice longer than one message.
    $notification->order->lines()->first()->update(['name' => ['ar' => str_repeat('ب', 5000), 'en' => 'x']]);
    Http::fake(['api.telegram.org/*' => Http::sequence()
        ->push(['ok' => true, 'result' => ['message_id' => 1]])
        ->push([], 502)
        ->push(['ok' => true, 'result' => ['message_id' => 2]])
        ->push(['ok' => true, 'result' => ['message_id' => 3]])]);

    runJob($notification);
    expect($notification->parts_sent)->toBe(1)->and($notification->status)->toBe(NotificationStatus::Pending);
    runJob($notification);

    expect($notification->status)->toBe(NotificationStatus::Sent)->and($notification->parts_sent)->toBeGreaterThan(1);
    $texts = Http::recorded()->map(fn (array $pair) => $pair[0]['text']);
    // The first part went once only; the one that failed went again.
    expect($texts->filter(fn (string $t) => $t === $texts[0]))->toHaveCount(1)->and($texts[2])->toBe($texts[1]);
});

describe('in the panel', function () {
    it('shows the latest status, every try in Arabic, and null for older orders', function () {
        useTelegram();
        Http::fake(['api.telegram.org/*' => Http::response([], 401)]);
        $notification = waitingOrder();
        runJob($notification);
        $auth = signIn(adminUser());

        $this->withHeaders($auth)->getJson('/api/v1/admin/orders')->assertOk()->assertJsonPath('data.0.notification_status', 'failed');
        $this->withHeaders($auth)->getJson("/api/v1/admin/orders/{$notification->order_id}")->assertOk()
            ->assertJsonPath('data.notifications.0.status', 'failed')
            ->assertJsonPath('data.notifications.0.channel', 'telegram')
            ->assertJsonPath('data.notifications.0.attempts', 1)
            ->assertJsonPath('data.notifications.0.error', 'رُفض الإرسال: التوكن غير صحيح.');

        OrderNotification::query()->delete();
        $this->withHeaders($auth)->getJson('/api/v1/admin/orders')->assertJsonPath('data.0.notification_status', null);
    });

    it('filters by each order\'s latest notification', function () {
        $first = waitingOrder();
        $second = waitingOrder(['phone' => '0561111111']);
        $first->update(['status' => NotificationStatus::Failed]);
        $second->update(['status' => NotificationStatus::Failed]);
        OrderNotification::waiting($second->order)->update(['status' => NotificationStatus::Sent]);
        $auth = signIn(adminUser());

        $ids = fn (string $status) => $this->withHeaders($auth)->getJson("/api/v1/admin/orders?notification={$status}")->assertOk()->json('data.*.id');
        expect($ids('failed'))->toBe([$first->order_id])->and($ids('sent'))->toBe([$second->order_id])->and($ids('pending'))->toBe([]);
        $this->withHeaders($auth)->getJson('/api/v1/admin/orders?notification=lost')->assertUnprocessable();
    });

    it('sends again as a new row, for staff too, and records who asked', function () {
        $notification = waitingOrder();
        $path = "/api/v1/admin/orders/{$notification->order_id}/notifications/resend";
        $this->postJson($path)->assertUnauthorized();
        $staff = signIn(adminUser(['role' => 'staff']));

        // The first is still waiting.
        $this->withHeaders($staff)->postJson($path)->assertConflict()->assertJsonPath('code', 'notification_pending');
        $notification->update(['status' => NotificationStatus::Failed]);

        $this->withHeaders($staff)->postJson($path)->assertStatus(202)->assertJsonPath('data.status', 'pending');

        expect(OrderNotification::query()->count())->toBe(2)
            ->and(AuditLog::query()->where('action', 'order.notification_resent')->count())->toBe(1);
        Queue::assertPushed(SendOrderNotification::class, 2);
        $this->withHeaders($staff)->postJson('/api/v1/admin/orders/999999/notifications/resend')->assertNotFound();
    });

    it('allows five resends of one order in ten minutes', function () {
        $notification = waitingOrder();
        $auth = signIn(adminUser());
        $path = "/api/v1/admin/orders/{$notification->order_id}/notifications/resend";

        foreach (range(1, 5) as $i) {
            OrderNotification::query()->update(['status' => NotificationStatus::Sent]);
            $this->withHeaders($auth)->postJson($path)->assertStatus(202);
        }

        OrderNotification::query()->update(['status' => NotificationStatus::Sent]);
        $this->withHeaders($auth)->postJson($path)->assertTooManyRequests()->assertHeader('Retry-After');
    });
});

it('queues again only what has waited well past its time', function () {
    $stuck = waitingOrder();
    $this->travel(6)->minutes();
    $fresh = waitingOrder(['phone' => '0561111111']);
    Queue::fake();

    $this->artisan('notify:retry-pending')->assertSuccessful();
    $this->artisan('notify:retry-pending')->assertSuccessful();

    Queue::assertPushed(SendOrderNotification::class, 1);
    Queue::assertPushed(fn (SendOrderNotification $job) => $job->notificationId === $stuck->id);
    expect($fresh->refresh()->status)->toBe(NotificationStatus::Pending);
});

it('sends a test message and lists the chats without printing the token', function () {
    useTelegram();
    Http::fake([
        'api.telegram.org/*/sendMessage' => Http::response(['ok' => true, 'result' => ['message_id' => 1]]),
        'api.telegram.org/*/getUpdates' => Http::response(['ok' => true, 'result' => [
            ['message' => ['chat' => ['id' => 4242, 'type' => 'private', 'first_name' => 'Owner']]],
        ]]),
    ]);

    $this->artisan('notify:test')->expectsOutputToContain('Sent with: telegram')->assertSuccessful();
    $this->artisan('notify:telegram-chats')->expectsOutputToContain('4242  private  Owner')->assertSuccessful();

    config(['order_notifications.telegram' => ['token' => null, 'chat_id' => null]]);
    $this->artisan('notify:test')->expectsOutputToContain('Not sent: not_configured')->assertFailed();
});
