<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** The home page lists some occasions only: the five it showed before (owner's decision). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('occasions', function (Blueprint $table) {
            $table->boolean('show_on_home')->default(true)->after('is_visible');
        });

        DB::table('occasions')->whereIn('slug', ['rest-relaxation', 'corporate'])->update(['show_on_home' => false]);
    }

    public function down(): void
    {
        Schema::table('occasions', function (Blueprint $table) {
            $table->dropColumn('show_on_home');
        });
    }
};
