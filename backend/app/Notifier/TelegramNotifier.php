<?php

namespace App\Notifier;

use Closure;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Throwable;

/** Telegram's Bot API, plain text. https://core.telegram.org/bots/api#sendmessage */
final class TelegramNotifier implements OrderNotifier
{
    /** Telegram takes 4096 characters; the margin covers characters it counts as two. */
    public const PART = 3500;

    public function __construct(private readonly ?string $token, private readonly ?string $chat) {}

    public function channel(): string
    {
        return 'telegram';
    }

    public function send(OrderMessage $message, int $skip, Closure $arrived): void
    {
        if (! $this->chat) {
            throw new NotifierFailure('not_configured', permanent: true);
        }

        foreach (self::parts($message->text) as $index => $part) {
            if ($index < $skip) {
                continue;
            }

            if ($index > $skip) {
                // Telegram asks for no more than one message a second in a chat.
                Sleep::for(1)->second();
            }

            $response = $this->call('sendMessage', [
                'chat_id' => $this->chat,
                'text' => $part,
                'link_preview_options' => ['is_disabled' => true],
            ]);
            $id = $response->json('result.message_id');
            $arrived($index + 1, is_scalar($id) ? (string) $id : null);
        }
    }

    /**
     * The chats that wrote to the bot lately, for finding TELEGRAM_CHAT_ID.
     *
     * @return array<string, array{type: string, name: string}>
     */
    public function chats(): array
    {
        $chats = [];

        foreach ((array) $this->call('getUpdates', [])->json('result') as $update) {
            $chat = $update['message']['chat'] ?? null;

            if (isset($chat['id'])) {
                $chats[(string) $chat['id']] = [
                    'type' => (string) ($chat['type'] ?? ''),
                    'name' => (string) ($chat['first_name'] ?? $chat['title'] ?? ''),
                ];
            }
        }

        return $chats;
    }

    /** @param  array<string, mixed>  $body */
    private function call(string $method, array $body): Response
    {
        if (! $this->token) {
            throw new NotifierFailure('not_configured', permanent: true);
        }

        try {
            $response = Http::timeout(10)->connectTimeout(5)->asJson()
                ->post("https://api.telegram.org/bot{$this->token}/{$method}", (object) $body);
        } catch (Throwable) {
            // Not chained: the client's message holds the address, and the address holds the token.
            throw new NotifierFailure('connection');
        }

        if ($response->successful() && $response->json('ok') === true) {
            return $response;
        }

        $status = $response->status();

        throw match (true) {
            $status === 429 => new NotifierFailure('rate_limited', retryAfter: (int) $response->json('parameters.retry_after') ?: null),
            in_array($status, [400, 401, 403, 404], true) => new NotifierFailure("rejected_{$status}", permanent: true),
            default => new NotifierFailure('provider_error'),
        };
    }

    /**
     * Cut between lines; a single line longer than a part is cut inside.
     *
     * @return list<string>
     */
    public static function parts(string $text): array
    {
        $parts = [''];

        foreach (explode("\n", $text) as $line) {
            foreach (mb_str_split($line, self::PART) ?: [''] as $piece) {
                $last = count($parts) - 1;
                $joined = $parts[$last] === '' ? $piece : $parts[$last]."\n".$piece;

                if (mb_strlen($joined) <= self::PART) {
                    $parts[$last] = $joined;
                } else {
                    $parts[] = $piece;
                }
            }
        }

        return array_values(array_filter($parts, fn (string $part) => trim($part) !== ''));
    }
}
