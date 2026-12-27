<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** The pages, their sections, the hero scenes and the card notes. Texts are {ar, en} JSON; an empty text is null. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hero_scenes', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->json('label');
            $table->json('message');
            $table->json('alt');
            $table->foreignId('occasion_id')->nullable()->constrained()->nullOnDelete();
            // Where the card's writing sits, in percent of the artwork, and the card's tilt.
            $table->decimal('card_x', 4, 1);
            $table->decimal('card_y', 4, 1);
            $table->decimal('card_rotate', 4, 1);
            $table->char('tint_color', 7);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('card_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('occasion_id')->constrained();
            $table->json('recipient');
            $table->json('body');
            $table->json('sender');
            $table->boolean('is_visible')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['occasion_id', 'sort_order']);
        });

        Schema::create('pages', function (Blueprint $table) {
            $table->id();
            $table->string('key', 20)->unique();
            $table->json('title');
            $table->json('lead')->nullable();
            // Headings, paragraphs and lists, plain text only.
            $table->json('blocks')->nullable();
            $table->json('seo_title')->nullable();
            $table->json('seo_description')->nullable();
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('page_id')->constrained()->cascadeOnDelete();
            $table->string('key', 40);
            $table->json('eyebrow')->nullable();
            $table->json('title')->nullable();
            $table->json('body')->nullable();
            $table->json('cta_label')->nullable();
            $table->boolean('is_visible')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['page_id', 'key']);
            $table->index(['page_id', 'sort_order']);
        });

        Schema::create('section_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('section_id')->constrained()->cascadeOnDelete();
            $table->json('title')->nullable();
            $table->json('text')->nullable();
            $table->boolean('is_visible')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['section_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('section_items');
        Schema::dropIfExists('sections');
        Schema::dropIfExists('pages');
        Schema::dropIfExists('card_notes');
        Schema::dropIfExists('hero_scenes');
    }
};
