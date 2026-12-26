<?php

use Database\Seeders\BuilderSeeder;
use Illuminate\Database\Migrations\Migration;

/** The first builder options, once (same reasoning as the first content). */
return new class extends Migration
{
    public function up(): void
    {
        (new BuilderSeeder)->run();
    }

    public function down(): void {}
};
