<?php

namespace App\Http\Requests;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

trait ChecksStaleForms
{
    /** Someone else saved the record since this form was opened. */
    public function isStale(Model $record): bool
    {
        $seen = $this->validated('updated_at');
        $stored = $record->getAttribute('updated_at');

        return is_string($seen) && $stored instanceof Carbon && Carbon::parse($seen)->getTimestamp() !== $stored->getTimestamp();
    }
}
