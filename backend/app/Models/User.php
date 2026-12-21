<?php

namespace App\Models;

use App\Enums\Role;
use App\Observers\UserObserver;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

/**
 * An admin or staff account.
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Role $role
 * @property bool $is_active
 */
#[ObservedBy(UserObserver::class)]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory;

    /**
     * A token that survives the next save (the session that is changing its own password).
     */
    public ?int $preserveTokenId = null;

    protected $fillable = ['name', 'email', 'password', 'role', 'is_active', 'password_changed_at'];

    protected $hidden = ['password'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'role' => Role::class,
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
            'password_changed_at' => 'datetime',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === Role::Admin;
    }

    /**
     * Signs the account out everywhere, except the one session named by $except.
     */
    public function revokeTokens(?int $except = null): void
    {
        $this->tokens()->when($except, fn ($query) => $query->where('id', '<>', $except))->delete();
    }
}
