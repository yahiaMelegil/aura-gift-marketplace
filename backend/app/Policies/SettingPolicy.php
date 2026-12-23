<?php

namespace App\Policies;

use App\Models\User;

/** Settings and the identity pictures are for admins only. */
class SettingPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function update(User $actor): bool
    {
        return $actor->isAdmin();
    }
}
