<?php

namespace App\Policies;

use App\Models\AuditLog;
use App\Models\User;

/**
 * The trail is read by admins and changed by nobody.
 */
class AuditLogPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function view(User $actor, AuditLog $log): bool
    {
        return $actor->isAdmin();
    }
}
