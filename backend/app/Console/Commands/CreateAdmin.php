<?php

namespace App\Console\Commands;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

/**
 * The only way the first admin comes to exist: there is no sign-up page. It asks for everything, and the
 * password is typed hidden, so it is never in a file, an argument or the shell history.
 */
class CreateAdmin extends Command
{
    protected $signature = 'admin:create {--staff : Create a staff account instead of an admin}';

    protected $description = 'Create an admin (or staff) account by answering questions';

    public function handle(): int
    {
        if (! $this->input->isInteractive()) {
            $this->components->error('This command asks questions, so it needs an interactive terminal.');

            return self::FAILURE;
        }

        $name = $this->ask('Name');
        $email = $this->ask('Email');
        $password = $this->secret('Password (at least '.config('admin.password_min_length').' characters)');
        $confirmation = $this->secret('Password again');

        $validator = Validator::make(
            ['name' => $name, 'email' => strtolower((string) $email), 'password' => $password, 'password_confirmation' => $confirmation],
            [
                'name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'string', 'email', 'max:190', 'unique:users,email'],
                'password' => ['required', 'string', 'min:'.config('admin.password_min_length'), 'max:255', 'confirmed'],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $role = $this->option('staff') ? Role::Staff : Role::Admin;
        $user = User::create([
            'name' => $name,
            'email' => strtolower((string) $email),
            'password' => $password,
            'role' => $role,
            'password_changed_at' => now(),
        ]);

        $this->components->info("Created {$role->value} #{$user->id} ({$user->email}).");

        return self::SUCCESS;
    }
}
