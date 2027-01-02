<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** One row for each time the owner is to be told about an order: the first and every "send again". */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            // The driver that last tried. A plain string: a new provider needs no migration.
            $table->string('channel', 20)->nullable();
            $table->string('status', 10)->index();
            $table->unsignedTinyInteger('attempts')->default(0);
            // A long message goes in parts; a retry continues after the last one that arrived.
            $table->unsignedTinyInteger('parts_sent')->default(0);
            // A short code of ours, never the provider's text: its address holds the token.
            $table->string('error', 40)->nullable();
            $table->string('provider_message_id', 64)->nullable();
            $table->timestamp('next_attempt_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_notifications');
    }
};
