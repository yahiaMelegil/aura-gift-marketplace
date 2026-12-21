<?php

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

it('lets only admins manage accounts', function () {
    $admin = User::factory()->create();
    $staff = User::factory()->staff()->create();
    $target = User::factory()->create();

    foreach (['viewAny' => [User::class], 'create' => [User::class], 'view' => [$target], 'update' => [$target]] as $ability => $arguments) {
        expect(Gate::forUser($admin)->allows($ability, $arguments))->toBeTrue("admin $ability")
            ->and(Gate::forUser($staff)->allows($ability, $arguments))->toBeFalse("staff $ability");
    }
});

it('never lets anyone delete their own account', function () {
    $admin = User::factory()->create();
    $other = User::factory()->create();

    expect(Gate::forUser($admin)->allows('delete', $admin))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('delete', $other))->toBeTrue()
        ->and(Gate::forUser(User::factory()->staff()->create())->allows('delete', $other))->toBeFalse();
});

it('lets only admins read the audit log and lets nobody change it', function () {
    $admin = User::factory()->create();
    $staff = User::factory()->staff()->create();
    $log = AuditLog::first() ?? AuditLog::create(['action' => 'test']);

    expect(Gate::forUser($admin)->allows('viewAny', AuditLog::class))->toBeTrue()
        ->and(Gate::forUser($staff)->allows('viewAny', AuditLog::class))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('view', $log))->toBeTrue()
        ->and(Gate::forUser($admin)->allows('update', $log))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('delete', $log))->toBeFalse();
});
