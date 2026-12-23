<?php

use Database\Seeders\ContentSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * The first content, once. A migration (not a release step) so that every environment gets it exactly one time and
 * a menu link deleted in the admin panel never comes back with the next release.
 */
return new class extends Migration
{
    public function up(): void
    {
        (new ContentSeeder)->run();
    }

    public function down(): void {}
};
