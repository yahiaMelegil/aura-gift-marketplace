<?php

use App\Enums\Role;
use App\Models\AuditLog;
use App\Models\User;

function auditedUser(): User
{
    return User::factory()->create(['password' => 'a-test-passphrase-123']);
}

it('records a sign-in and a failed sign-in without the password', function () {
    $user = auditedUser();

    $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'a-test-passphrase-123'])->assertOk();
    $this->postJson('/api/v1/admin/auth/login', ['email' => 'nobody@example.test', 'password' => 'guess-guess-guess'])->assertStatus(422);

    $login = AuditLog::where('action', 'auth.login')->sole();
    expect($login->user_id)->toBe($user->id)->and($login->subject_id)->toBe($user->id);

    $failed = AuditLog::where('action', 'auth.login_failed')->sole();
    expect($failed->user_id)->toBeNull()
        ->and($failed->changes)->toBe(['email' => 'nobody@example.test'])
        ->and(json_encode(AuditLog::all()))->not->toContain('guess-guess-guess');
});

it('records logout and a password change, and never the password or its hash', function () {
    $user = auditedUser();
    $token = $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'a-test-passphrase-123'])->json('data.token');
    $headers = ['Authorization' => 'Bearer '.$token];

    $this->putJson('/api/v1/admin/auth/password', ['current_password' => 'a-test-passphrase-123', 'password' => 'my-new-passphrase-456'], $headers)->assertNoContent();
    $this->postJson('/api/v1/admin/auth/logout', [], $headers)->assertNoContent();

    expect(AuditLog::where('action', 'auth.logout')->count())->toBe(1);

    $change = AuditLog::where('action', 'user.updated')->latest('id')->firstOrFail();
    expect($change->user_id)->toBe($user->id)
        ->and($change->changes['password'])->toBe('[hidden]')
        ->and(json_encode(AuditLog::all()))->not->toContain('my-new-passphrase-456')->not->toContain('$2y$');
});

it('records account creation, a role change and a deactivation', function () {
    $user = User::factory()->create(['role' => Role::Staff]);

    expect(AuditLog::where('action', 'user.created')->sole()->changes)->toMatchArray(['email' => $user->email, 'role' => 'staff']);

    $user->update(['role' => Role::Admin]);
    $user->update(['is_active' => false]);

    $updates = AuditLog::where('action', 'user.updated')->orderBy('id')->get();
    expect($updates)->toHaveCount(2)
        ->and($updates[0]->changes)->toMatchArray(['role' => 'admin'])
        ->and($updates[1]->changes)->toMatchArray(['is_active' => false]);
});

it('does not log a plain sign-in time as an account change', function () {
    $user = auditedUser();
    $this->postJson('/api/v1/admin/auth/login', ['email' => $user->email, 'password' => 'a-test-passphrase-123'])->assertOk();

    expect(AuditLog::where('action', 'user.updated')->count())->toBe(0);
});

it('keeps the log lines when an account is removed', function () {
    $user = auditedUser();
    $id = AuditLog::where('action', 'user.created')->sole()->id;

    $user->delete();

    expect(AuditLog::find($id))->not->toBeNull()->and(AuditLog::find($id)->user_id)->toBeNull();
});
