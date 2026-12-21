<?php

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

const NEW_PASS = 'a-new-passphrase-789';

function ask(string $email, string $one, string $two)
{
    return test()->artisan('admin:reset-password')
        ->expectsQuestion('Email', $email)
        ->expectsQuestion('New password (at least 12 characters)', $one)
        ->expectsQuestion('New password again', $two);
}

it('sets the new password, ends every session and writes the audit log', function () {
    $user = User::factory()->create(['email' => 'owner@example.test', 'password' => 'the-old-passphrase-1']);
    $user->createToken('admin', ['admin']);
    $user->createToken('admin', ['admin']);

    ask('Owner@Example.test', NEW_PASS, NEW_PASS)->assertSuccessful();

    $user->refresh();
    expect(Hash::check(NEW_PASS, $user->password))->toBeTrue()
        ->and($user->password_changed_at)->not->toBeNull()
        ->and($user->tokens()->count())->toBe(0);

    $reset = AuditLog::where('action', 'user.password_reset')->sole();
    expect($reset->subject_id)->toBe($user->id)
        ->and(json_encode(AuditLog::all()))->not->toContain(NEW_PASS)->not->toContain('$2y$');
});

it('lets the new password sign in and not the old one', function () {
    $user = User::factory()->create(['password' => 'the-old-passphrase-1']);
    ask($user->email, NEW_PASS, NEW_PASS)->assertSuccessful();

    $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'the-old-passphrase-1'])->assertStatus(422);
    $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => NEW_PASS])->assertOk();
});

it('refuses an unknown email, a short password and a mismatch, and changes nothing', function () {
    $user = User::factory()->create(['password' => 'the-old-passphrase-1']);
    $user->createToken('admin', ['admin']);

    // It stops at the email, before asking for a password.
    $this->artisan('admin:reset-password')->expectsQuestion('Email', 'nobody@example.test')->assertFailed();
    ask($user->email, 'short', 'short')->assertFailed();
    ask($user->email, NEW_PASS, 'a-different-passphrase-1')->assertFailed();

    expect(Hash::check('the-old-passphrase-1', $user->fresh()->password))->toBeTrue()
        ->and($user->tokens()->count())->toBe(1)
        ->and(AuditLog::where('action', 'user.password_reset')->count())->toBe(0);
});

it('works for a deactivated account too, without reactivating it', function () {
    $user = User::factory()->inactive()->create();
    ask($user->email, NEW_PASS, NEW_PASS)->assertSuccessful();

    expect($user->fresh()->is_active)->toBeFalse();
});
