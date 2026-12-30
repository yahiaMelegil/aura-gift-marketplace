<?php

namespace App\Policies;

use App\Models\User;

/** Orders are the daily work of admins and staff. Nobody creates or deletes them in the panel. */
class OrderPolicy
{
    public function viewAny(User $actor): bool
    {
        return true;
    }

    public function view(User $actor): bool
    {
        return true;
    }

    public function update(User $actor): bool
    {
        return true;
    }

    /** Back a step, or opening a cancelled order again. */
    public function goBack(User $actor): bool
    {
        return $actor->isAdmin();
    }
}
