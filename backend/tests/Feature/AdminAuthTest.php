<?php

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

const PASSPHRASE = 'a-test-passphrase-123';

function adminUser(array $state = []): User
{
    return User::factory()->create(['password' => PASSPHRASE, ...$state]);
}

/** Signs in through the real endpoint and returns the Bearer header for later calls. */
function signIn(User $user, string $password = PASSPHRASE): array
{
    $token = test()->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => $password])
        ->assertOk()->json('data.token');

    return ['Authorization' => 'Bearer '.$token];
}

describe('login', function () {
    it('returns a token, its end and the user, and notes the sign-in time', function () {
        $user = adminUser(['name' => 'Rana']);

        $this->postJson('/api/v1/admin/auth/login', ['email' => strtoupper($user->email), 'password' => PASSPHRASE])
            ->assertOk()
            ->assertJsonStructure(['data' => ['token', 'expires_at', 'user' => ['id', 'name', 'email', 'role', 'is_active']]])
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonPath('data.user.name', 'Rana')
            ->assertJsonMissingPath('data.user.password');

        expect($user->fresh()->last_login_at)->not->toBeNull();
    });

    it('gives the token the ability of the role and an 8 hour end', function () {
        $user = adminUser(['role' => 'staff']);

        $body = $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => PASSPHRASE])->json('data');

        $token = PersonalAccessToken::findToken($body['token']);
        expect($token->abilities)->toBe(['staff'])
            ->and(now()->diffInMinutes($token->expires_at))->toBeBetween(479, 481);
    });

    it('answers the same way for an unknown email, a wrong password and a deactivated account', function () {
        $real = adminUser();
        $off = adminUser(['is_active' => false]);

        $bodies = collect([
            ['email' => 'nobody@example.test', 'password' => PASSPHRASE],
            ['email' => $real->email, 'password' => 'wrong-password-123'],
            ['email' => $off->email, 'password' => PASSPHRASE],
        ])->map(fn ($payload) => $this->postJson('/api/v1/admin/auth/login', $payload)
            ->assertStatus(422)
            ->assertJsonPath('code', 'invalid_credentials')
            ->json());

        expect($bodies->unique()->count())->toBe(1)
            ->and($bodies[0]['errors']['email'])->toHaveCount(1);
    });

    it('validates the fields (422)', function () {
        $this->postJson('/api/v1/admin/auth/login', [])
            ->assertStatus(422)
            ->assertJsonPath('code', 'validation_failed')
            ->assertJsonValidationErrors(['email', 'password']);

        $this->postJson('/api/v1/admin/auth/login', ['email' => 'not-an-email', 'password' => 'x'])
            ->assertJsonValidationErrors(['email']);
    });

    it('limits sign-in to 5 a minute for one email and address, then answers 429', function () {
        $user = adminUser();

        foreach (range(1, 5) as $i) {
            $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'wrong-password-123'])->assertStatus(422);
        }

        $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => PASSPHRASE])
            ->assertStatus(429)
            ->assertJsonPath('code', 'too_many_requests')
            ->assertHeader('Retry-After');

        // Another email is not affected.
        $other = adminUser();
        $this->postJson('/api/v1/admin/auth/login', ['email' => $other->email, 'password' => PASSPHRASE])->assertOk();
    });

    it('lets the same email in again after the minute', function () {
        $user = adminUser();
        foreach (range(1, 5) as $i) {
            $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'wrong-password-123']);
        }

        $this->travel(61)->seconds();

        $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => PASSPHRASE])->assertOk();
    });
});

describe('me and logout', function () {
    it('shows the signed-in user', function () {
        $user = adminUser();

        $this->getJson('/api/v1/admin/auth/me', signIn($user))
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);
    });

    it('answers 401 without a token or with a wrong one', function () {
        $this->getJson('/api/v1/admin/auth/me')->assertStatus(401)->assertJsonPath('code', 'unauthenticated');
        $this->getJson('/api/v1/admin/auth/me', ['Authorization' => 'Bearer 1|nonsense'])->assertStatus(401);
        $this->postJson('/api/v1/admin/auth/logout')->assertStatus(401);
        $this->putJson('/api/v1/admin/auth/password', [])->assertStatus(401);
    });

    it('answers 401 and 422 as JSON even when the client sends no Accept header', function () {
        $this->get('/api/v1/admin/auth/me')->assertStatus(401)->assertJsonPath('code', 'unauthenticated');

        $this->post('/api/v1/admin/auth/login', [])
            ->assertStatus(422)
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('code', 'validation_failed');
    });

    it('answers 403 for a token without the admin or staff ability', function () {
        $user = adminUser();
        $token = $user->createToken('other', ['something-else'])->plainTextToken;

        $this->getJson('/api/v1/admin/auth/me', ['Authorization' => 'Bearer '.$token])
            ->assertStatus(403)
            ->assertJsonPath('code', 'forbidden');
    });

    it('logout revokes that token only', function () {
        $user = adminUser();
        $first = signIn($user);
        $second = signIn($user);

        $this->postJson('/api/v1/admin/auth/logout', [], $first)->assertNoContent();

        expect($user->tokens()->count())->toBe(1);
        app('auth')->forgetGuards();
        $this->getJson('/api/v1/admin/auth/me', $first)->assertStatus(401);
        app('auth')->forgetGuards();
        $this->getJson('/api/v1/admin/auth/me', $second)->assertOk();
    });
});

describe('token life', function () {
    it('stops working after 8 hours even if it is used all the time', function () {
        $user = adminUser();
        $headers = signIn($user);

        foreach (range(1, 15) as $i) {
            $this->travel(30)->minutes();
            app('auth')->forgetGuards();
            $this->getJson('/api/v1/admin/auth/me', $headers)->assertOk();
        }

        $this->travel(31)->minutes();
        app('auth')->forgetGuards();
        $this->getJson('/api/v1/admin/auth/me', $headers)->assertStatus(401);
    });

    it('stops working after an hour without use, and the token is deleted', function () {
        $user = adminUser();
        $headers = signIn($user);

        $this->travel(61)->minutes();

        $this->getJson('/api/v1/admin/auth/me', $headers)->assertStatus(401);
        expect($user->tokens()->count())->toBe(0);
    });

    it('stays alive while it is used inside the idle limit', function () {
        $user = adminUser();
        $headers = signIn($user);

        foreach ([50, 50, 50] as $minutes) {
            $this->travel($minutes)->minutes();
            app('auth')->forgetGuards();
            $this->getJson('/api/v1/admin/auth/me', $headers)->assertOk();
        }
    });

    it('is rejected the moment the account is deactivated, and its tokens are deleted', function () {
        $user = adminUser();
        $headers = signIn($user);
        signIn($user);

        $user->update(['is_active' => false]);

        expect($user->tokens()->count())->toBe(0);
        $this->getJson('/api/v1/admin/auth/me', $headers)->assertStatus(401);
    });

    it('is rejected when the role changes (a new sign-in is needed)', function () {
        $user = adminUser();
        $headers = signIn($user);

        $user->update(['role' => 'staff']);

        $this->getJson('/api/v1/admin/auth/me', $headers)->assertStatus(401);
    });

    it('is rejected when the password is reset by someone else', function () {
        $user = adminUser();
        $headers = signIn($user);

        $user->update(['password' => 'a-brand-new-passphrase-1']);

        $this->getJson('/api/v1/admin/auth/me', $headers)->assertStatus(401);
    });
});

describe('changing your own password', function () {
    it('changes it, ends the other sessions and keeps this one', function () {
        $user = adminUser();
        $mine = signIn($user);
        $other = signIn($user);

        $this->putJson('/api/v1/admin/auth/password', ['current_password' => PASSPHRASE, 'password' => 'my-new-passphrase-456'], $mine)
            ->assertNoContent();

        app('auth')->forgetGuards();
        $this->getJson('/api/v1/admin/auth/me', $mine)->assertOk();
        app('auth')->forgetGuards();
        $this->getJson('/api/v1/admin/auth/me', $other)->assertStatus(401);

        expect($user->fresh()->password_changed_at)->not->toBeNull();
        $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'my-new-passphrase-456'])->assertOk();
    });

    it('refuses a wrong current password (422) and changes nothing', function () {
        $user = adminUser();
        $headers = signIn($user);

        $this->putJson('/api/v1/admin/auth/password', ['current_password' => 'not-my-password-1', 'password' => 'my-new-passphrase-456'], $headers)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password']);

        $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => PASSPHRASE])->assertOk();
    });

    it('needs 12 characters and a password different from the current one (422)', function () {
        $user = adminUser();
        $headers = signIn($user);

        $this->putJson('/api/v1/admin/auth/password', ['current_password' => PASSPHRASE, 'password' => 'short-pass1'], $headers)
            ->assertJsonValidationErrors(['password']);
        $this->putJson('/api/v1/admin/auth/password', ['current_password' => PASSPHRASE, 'password' => PASSPHRASE], $headers)
            ->assertJsonValidationErrors(['password']);
        $this->putJson('/api/v1/admin/auth/password', [], $headers)
            ->assertJsonValidationErrors(['current_password', 'password']);
    });

    it('is limited to 5 tries a minute', function () {
        $user = adminUser();
        $headers = signIn($user);

        foreach (range(1, 5) as $i) {
            $this->putJson('/api/v1/admin/auth/password', ['current_password' => 'not-my-password-1', 'password' => 'my-new-passphrase-456'], $headers)->assertStatus(422);
        }

        $this->putJson('/api/v1/admin/auth/password', ['current_password' => PASSPHRASE, 'password' => 'my-new-passphrase-456'], $headers)->assertStatus(429);
    });
});

describe('headers on /api/v1/admin/*', function () {
    it('sends no-store and noindex on success and on every error', function () {
        $user = adminUser();
        $good = $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => PASSPHRASE]);
        $responses = [
            $good,
            $this->postJson('/api/v1/admin/auth/login', []),
            $this->getJson('/api/v1/admin/auth/me'),
            $this->getJson('/api/v1/admin/auth/me', ['Authorization' => 'Bearer '.$good->json('data.token')]),
            $this->getJson('/api/v1/admin/nothing'),
        ];

        foreach ($responses as $response) {
            expect($response->headers->get('Cache-Control'))->toContain('no-store')
                ->and($response->headers->get('X-Robots-Tag'))->toBe('noindex, nofollow');
        }
    });

    it('does not put the admin headers on public routes', function () {
        expect($this->getJson('/api/v1/health')->headers->get('X-Robots-Tag'))->toBeNull();
    });
});
