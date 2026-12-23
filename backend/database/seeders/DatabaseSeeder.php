<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * The content seeders arrive with their stages (docs/backend-design.md, section 8). Safe to run again.
     */
    public function run(): void
    {
        $this->call(ContentSeeder::class);
    }
}
