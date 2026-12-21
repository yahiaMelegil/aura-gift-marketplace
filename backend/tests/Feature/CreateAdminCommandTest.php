<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('creates the first admin from the answers and stores only a hash', function () {
    $this->artisan('admin:create')
        ->expectsQuestion('Name', 'Yahia')
        ->expectsQuestion('Email', 'Owner@Example.test')
        ->expectsQuestion('Password (at least 12 characters)', 'typed-at-the-prompt-1')
        ->expectsQuestion('Password again', 'typed-at-the-prompt-1')
        ->assertSuccessful();

    $user = User::sole();
    expect($user->email)->toBe('owner@example.test')
        ->and($user->role)->toBe(Role::Admin)
        ->and($user->is_active)->toBeTrue()
        ->and($user->password)->not->toBe('typed-at-the-prompt-1')
        ->and(Hash::check('typed-at-the-prompt-1', $user->password))->toBeTrue();
});

it('can create a staff account', function () {
    $this->artisan('admin:create --staff')
        ->expectsQuestion('Name', 'Staff')
        ->expectsQuestion('Email', 'staff@example.test')
        ->expectsQuestion('Password (at least 12 characters)', 'typed-at-the-prompt-1')
        ->expectsQuestion('Password again', 'typed-at-the-prompt-1')
        ->assertSuccessful();

    expect(User::sole()->role)->toBe(Role::Staff);
});

it('refuses a short password, a mismatch and a taken email', function () {
    User::factory()->create(['email' => 'taken@example.test']);

    $ask = fn (string $email, string $one, string $two) => $this->artisan('admin:create')
        ->expectsQuestion('Name', 'X')
        ->expectsQuestion('Email', $email)
        ->expectsQuestion('Password (at least 12 characters)', $one)
        ->expectsQuestion('Password again', $two)
        ->assertFailed();

    $ask('new@example.test', 'short', 'short');
    $ask('new@example.test', 'long-enough-password-1', 'different-password-22');
    $ask('taken@example.test', 'long-enough-password-1', 'long-enough-password-1');

    expect(User::count())->toBe(1);
});

it('writes no password in the repository seeders or migrations', function () {
    $files = array_merge(glob(database_path('seeders/*.php')), glob(database_path('migrations/*.php')), glob(database_path('factories/*.php')));

    foreach ($files as $file) {
        expect(file_get_contents($file))->not->toMatch('/[\'"]password[\'"]\s*=>\s*[\'"][^\'"]{4,}[\'"]/');
    }
});
