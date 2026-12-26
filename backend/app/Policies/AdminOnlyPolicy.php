<?php

namespace App\Policies;

use App\Models\User;

/** Records only admins see and edit. */
abstract class AdminOnlyPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function view(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function create(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function update(User $actor): bool
    {
        return $actor->isAdmin();
    }

    public function delete(User $actor): bool
    {
        return $actor->isAdmin();
    }
}
