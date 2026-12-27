<?php

use Database\Seeders\PageContentSeeder;
use Illuminate\Database\Migrations\Migration;

/** The first pages, hero scenes and notes, once (same reasoning as the first content). */
return new class extends Migration
{
    public function up(): void
    {
        (new PageContentSeeder)->run();
    }

    public function down(): void {}
};
