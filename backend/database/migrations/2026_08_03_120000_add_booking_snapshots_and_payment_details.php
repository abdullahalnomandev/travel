<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('tour_slug')->nullable()->after('tour_option_id');
            $table->string('tour_location')->nullable()->after('tour_title');
            $table->string('tour_image')->nullable()->after('tour_location');
            $table->text('tour_description')->nullable()->after('tour_image');
            $table->text('tour_option_description')->nullable()->after('tour_option_name');
            $table->string('tour_duration')->nullable()->after('tour_option_description');
            $table->unsignedInteger('unit_price')->default(0)->after('children');
            $table->unsignedSmallInteger('guest_count')->default(1)->after('unit_price');
            $table->unsignedInteger('subtotal_amount')->default(0)->after('guest_count');
            $table->timestamp('paid_at')->nullable()->after('status');
            $table->timestamp('cancelled_at')->nullable()->after('paid_at');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('transaction_number')->nullable()->unique()->after('order_id');
            $table->string('payment_method')->default('stripe')->after('currency');
            $table->string('payment_method_type')->nullable()->after('payment_method');
            $table->string('card_brand')->nullable()->after('payment_method_type');
            $table->string('card_last4', 4)->nullable()->after('card_brand');
            $table->string('stripe_customer_id')->nullable()->after('stripe_payment_intent_id');
            $table->string('stripe_charge_id')->nullable()->after('stripe_customer_id');
            $table->text('receipt_url')->nullable()->after('stripe_charge_id');
            $table->text('stripe_checkout_url')->nullable()->after('receipt_url');
            $table->string('stripe_payment_status')->nullable()->after('stripe_checkout_url');
            $table->text('failure_message')->nullable()->after('stripe_payment_status');
            $table->json('stripe_metadata')->nullable()->after('failure_message');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'tour_slug',
                'tour_location',
                'tour_image',
                'tour_description',
                'tour_option_description',
                'tour_duration',
                'unit_price',
                'guest_count',
                'subtotal_amount',
                'paid_at',
                'cancelled_at',
            ]);
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn([
                'transaction_number',
                'payment_method',
                'payment_method_type',
                'card_brand',
                'card_last4',
                'stripe_customer_id',
                'stripe_charge_id',
                'receipt_url',
                'stripe_checkout_url',
                'stripe_payment_status',
                'failure_message',
                'stripe_metadata',
            ]);
        });
    }
};
