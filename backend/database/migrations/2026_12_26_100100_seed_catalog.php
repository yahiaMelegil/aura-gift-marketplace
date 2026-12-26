<?php

use Database\Seeders\CatalogSeeder;
use Illuminate\Database\Migrations\Migration;

/** The first catalog, once (same reasoning as the first content). */
return new class extends Migration
{
    public function up(): void
    {
        (new CatalogSeeder)->run();
    }

    public function down(): void {}
};
