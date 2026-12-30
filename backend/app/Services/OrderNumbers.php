<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

/** `AURA-YYYY-NNNNNN`, from 1 each year. */
final class OrderNumbers
{
    /**
     * Call inside the order's transaction. One statement creates or advances the year's row and locks it until the
     * commit, so orders made at once wait for each other, and a failed one gives its number back. (Inserting the
     * row first and locking it after deadlocks under load.)
     */
    public static function next(?string $connection = null): string
    {
        $database = DB::connection($connection);
        $year = now(config('orders.timezone'))->year;

        $database->statement('INSERT INTO order_sequences (year, last_number) VALUES (?, LAST_INSERT_ID(1)) ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1)', [$year]);
        $number = (int) $database->selectOne('SELECT LAST_INSERT_ID() AS number')->number;

        return sprintf('AURA-%d-%06d', $year, $number);
    }
}
