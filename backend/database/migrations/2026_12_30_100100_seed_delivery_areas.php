<?php

use Database\Seeders\DeliveryAreaSeeder;
use Illuminate\Database\Migrations\Migration;

/** The first delivery areas, once. */
return new class extends Migration
{
    public function up(): void
    {
        (new DeliveryAreaSeeder)->run();
    }

    public function down(): void {}
};
