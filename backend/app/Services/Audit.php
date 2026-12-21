<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

/**
 * Writes the audit trail (sign-ins, accounts, and later orders and settings).
 * Secrets never reach it: any key that looks like one is replaced before saving.
 */
final class Audit
{
    private const SECRET_KEYS = '/password|token|secret/i';

    /**
     * @param  array<string, mixed>  $changes
     */
    public static function record(string $action, ?Model $subject = null, array $changes = [], ?User $actor = null): AuditLog
    {
        $actor ??= auth('sanctum')->user();
        $console = app()->runningInConsole() && ! app()->runningUnitTests();

        return AuditLog::create([
            'user_id' => $actor instanceof User ? $actor->getKey() : null,
            'action' => $action,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => $subject?->getKey(),
            'changes' => $changes === [] ? null : self::scrub($changes),
            'ip' => $console ? null : request()->ip(),
        ]);
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array<string, mixed>
     */
    private static function scrub(array $values): array
    {
        foreach ($values as $key => $value) {
            if (preg_match(self::SECRET_KEYS, (string) $key)) {
                $values[$key] = '[hidden]';
            } elseif (is_array($value)) {
                $values[$key] = self::scrub($value);
            }
        }

        return $values;
    }
}
