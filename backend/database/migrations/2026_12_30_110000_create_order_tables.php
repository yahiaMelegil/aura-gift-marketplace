<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Orders and what was in them, frozen: names, prices, fee and small pictures as they were when ordered. The ids of
 * the things ordered are kept for reference only and are never read to show an order.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_sequences', function (Blueprint $table) {
            $table->unsignedSmallInteger('year')->primary();
            $table->unsignedInteger('last_number');
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 20)->unique();
            $table->char('idempotency_key', 36)->unique();
            $table->char('request_hash', 64);
            $table->string('status', 20);
            $table->string('customer_name', 120);
            $table->string('phone', 16)->index();
            $table->string('recipient_name', 120);
            $table->string('recipient_phone', 16);
            $table->date('preferred_delivery_date')->nullable();
            $table->foreignId('area_id')->constrained('delivery_areas');
            $table->json('area_name');
            $table->string('address', 500);
            $table->string('notes', 500)->nullable();
            $table->char('lang', 2);
            // Big integers: 30 lines of 99 boxes pass what 32 bits hold.
            $table->unsignedBigInteger('subtotal_agorot');
            $table->unsignedBigInteger('delivery_fee_agorot');
            $table->unsignedBigInteger('total_agorot');
            $table->string('payment_method', 10)->default('cod');
            $table->timestamps();
            $table->index(['status', 'created_at']);
            $table->index('created_at');
        });

        Schema::create('order_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20);
            $table->unsignedBigInteger('product_id')->nullable();
            $table->unsignedBigInteger('packaging_id')->nullable();
            $table->unsignedBigInteger('card_style_id')->nullable();
            $table->json('name');
            $table->unsignedBigInteger('unit_price_agorot');
            $table->unsignedTinyInteger('qty');
            $table->unsignedBigInteger('line_total_agorot');
            $table->string('thumbnail_path', 100)->nullable();
            // A custom box: its packaging's price and card design. A ready-made box: what was listed in it.
            $table->json('snapshot');
            $table->string('card_to', 40)->nullable();
            $table->string('card_from', 40)->nullable();
            $table->string('card_message', 240)->nullable();
        });

        Schema::create('order_line_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_line_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('box_item_id')->nullable();
            $table->json('name');
            $table->unsignedInteger('unit_price_agorot');
            $table->unsignedTinyInteger('slots');
            $table->unsignedTinyInteger('qty');
            $table->string('thumbnail_path', 100)->nullable();
        });

        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20);
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('note', 500)->nullable();
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        foreach (['order_status_history', 'order_line_items', 'order_lines', 'orders', 'order_sequences'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
