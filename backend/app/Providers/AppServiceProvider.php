<?php

namespace App\Providers;

use App\Http\Middleware\PublicWrite;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        $this->configureRateLimits();
        $this->configureTokens();
    }

    /**
     * Sign-in is limited per email and address together, so one guesser cannot lock the real owner out
     * from another address, and one address cannot try many accounts quickly.
     */
    private function configureRateLimits(): void
    {
        // Public content, per address. Cached by the browser for a minute, so a visitor stays far below this.
        RateLimiter::for('public', fn (Request $request) => Limit::perMinute(120)->by('public|'.$request->ip()));

        // Pricing a cart, per address. Each attempt counts.
        RateLimiter::for('quotes', fn (Request $request) => Limit::perMinute(30)->by('quotes|'.$request->ip()));

        // The wide limit on everything sent; PlaceOrder holds the narrow ones, for forms that are right.
        RateLimiter::for('orders', function (Request $request) {
            // This runs before the route's own middleware, and the refusal is read by the visitor.
            PublicWrite::useVisitorLanguage($request);

            return Limit::perMinutes(10, config('orders.requests_per_ten_minutes'))->by('orders|'.$request->ip());
        });

        RateLimiter::for('admin-login', fn (Request $request) => Limit::perMinute(config('admin.login_attempts_per_minute'))
            ->by(strtolower((string) $request->input('email')).'|'.$request->ip()));

        RateLimiter::for('admin-password', fn (Request $request) => Limit::perMinute(config('admin.login_attempts_per_minute'))
            ->by('password|'.($request->user()?->getAuthIdentifier() ?? $request->ip())));
    }

    /**
     * Sanctum already checks the 8 hour life. This adds: a token that sat unused longer than the idle limit
     * dies (and is deleted), and a token whose account is deactivated stops working. A role change deletes the tokens (UserObserver).
     */
    private function configureTokens(): void
    {
        Sanctum::authenticateAccessTokensUsing(function (PersonalAccessToken $token, bool $valid): bool {
            if (! $valid) {
                return false;
            }

            $user = $token->tokenable;
            $idleMinutes = (int) config('admin.idle_timeout_minutes');
            $lastSeen = $token->last_used_at ?? $token->created_at;

            if ($idleMinutes > 0 && $lastSeen->lt(now()->subMinutes($idleMinutes))) {
                $token->delete();

                return false;
            }

            return $user instanceof User && $user->is_active;
        });
    }
}
