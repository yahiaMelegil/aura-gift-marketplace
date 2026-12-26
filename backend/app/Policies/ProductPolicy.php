<?php

namespace App\Policies;

use App\Models\User;

/** Staff read the boxes and say whether one is available; everything else is for admins. */
class ProductPolicy
{
    public function viewAny(User $actor): bool
    {
        return true;
    }

    public function view(User $actor): bool
    {
        return true;
    }

    public function setAvailability(User $actor): bool
    {
        return true;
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
