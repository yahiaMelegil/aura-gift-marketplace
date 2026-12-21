<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * For tests only. The password is random unless the test names one: no password is written in a file.
 *
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'password' => Str::random(24),
            'role' => Role::Admin,
            'is_active' => true,
        ];
    }

    public function staff(): static
    {
        return $this->state(['role' => Role::Staff]);
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
