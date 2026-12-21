<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Audit;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

/**
 * There is no "forgot password" page: when someone loses their password, whoever runs the server resets it here.
 * The new password is typed hidden. The account is signed out everywhere (UserObserver deletes its tokens
 * when the password changes) and the reset is written to audit_logs.
 */
class ResetAdminPassword extends Command
{
    protected $signature = 'admin:reset-password';

    protected $description = 'Set a new password for an admin or staff account and sign it out everywhere';

    public function handle(): int
    {
        if (! $this->input->isInteractive()) {
            $this->components->error('This command asks questions, so it needs an interactive terminal.');

            return self::FAILURE;
        }

        $email = strtolower((string) $this->ask('Email'));
        $user = User::where('email', $email)->first();

        if (! $user) {
            $this->components->error('No account has that email.');

            return self::FAILURE;
        }

        $password = $this->secret('New password (at least '.config('admin.password_min_length').' characters)');
        $confirmation = $this->secret('New password again');

        $validator = Validator::make(
            ['password' => $password, 'password_confirmation' => $confirmation],
            ['password' => ['required', 'string', 'min:'.config('admin.password_min_length'), 'max:255', 'confirmed']],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $user->update(['password' => $password, 'password_changed_at' => now()]);
        Audit::record('user.password_reset', $user, ['email' => $user->email]);

        $this->components->info("Password changed for {$user->email}. All their sessions were ended.");

        return self::SUCCESS;
    }
}
