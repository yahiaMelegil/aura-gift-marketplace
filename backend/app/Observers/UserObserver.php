<?php

namespace App\Observers;

use App\Models\User;
use App\Services\Audit;
use Illuminate\Support\Arr;

/**
 * Keeps accounts and their sessions in step: a new password, a deactivation or a new role signs the
 * account out (except the session that is changing its own password), and every change is audited.
 */
class UserObserver
{
    public function created(User $user): void
    {
        Audit::record('user.created', $user, ['email' => $user->email, 'role' => $user->role->value]);
    }

    public function updated(User $user): void
    {
        $deactivated = $user->wasChanged('is_active') && ! $user->is_active;

        if ($user->wasChanged('password') || $user->wasChanged('role') || $deactivated) {
            $user->revokeTokens($user->preserveTokenId);
        }

        $changes = Arr::except($user->getChanges(), ['updated_at', 'last_login_at']);
        if ($changes !== []) {
            Audit::record('user.updated', $user, $changes);
        }
    }
}
