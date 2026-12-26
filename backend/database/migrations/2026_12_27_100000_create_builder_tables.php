<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** What the box builder offers. Soft deletes: old orders point at these records. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('packagings', function (Blueprint $table) {
            $this->common($table);
            $table->json('description');
            $table->unsignedTinyInteger('capacity');
        });

        Schema::create('box_items', function (Blueprint $table) {
            $this->common($table);
            $table->json('kind')->nullable();
            $table->unsignedTinyInteger('slots')->default(1);
            $table->boolean('is_available')->default(true);
        });

        Schema::create('card_styles', function (Blueprint $table) {
            $this->common($table);
            $table->char('bg_color', 7);
            $table->char('ink_color', 7);
            // Where the writing sits on the preview, in percent from each side.
            $table->json('text_area');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('card_styles');
        Schema::dropIfExists('box_items');
        Schema::dropIfExists('packagings');
    }

    private function common(Blueprint $table): void
    {
        $table->id();
        $table->string('slug', 60)->unique();
        $table->json('name');
        $table->unsignedInteger('price_agorot');
        $table->boolean('is_visible')->default(true);
        $table->unsignedSmallInteger('sort_order')->default(0);
        $table->timestamps();
        $table->softDeletes();
        $table->index(['is_visible', 'sort_order']);
    }
};
