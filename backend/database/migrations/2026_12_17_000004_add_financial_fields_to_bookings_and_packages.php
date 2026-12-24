<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('packages', function (Blueprint $table): void {
            $table->unsignedBigInteger('base_price')->default(0)->after('price_label');
        });

        Schema::table('bookings', function (Blueprint $table): void {
            $table->unsignedBigInteger('package_price')->default(0)->after('status');
            $table->unsignedBigInteger('addon_amount')->default(0)->after('package_price');
            $table->unsignedBigInteger('discount_amount')->default(0)->after('addon_amount');
            $table->unsignedBigInteger('amount_paid')->default(0)->after('discount_amount');
            $table->string('payment_status', 20)->default('unpaid')->after('amount_paid');
            $table->string('payment_method', 40)->nullable()->after('payment_status');
            $table->timestamp('paid_at')->nullable()->after('payment_method');

            $table->index('payment_status');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $table->dropIndex(['payment_status']);
            $table->dropColumn([
                'package_price',
                'addon_amount',
                'discount_amount',
                'amount_paid',
                'payment_status',
                'payment_method',
                'paid_at',
            ]);
        });

        Schema::table('packages', function (Blueprint $table): void {
            $table->dropColumn('base_price');
        });
    }
};
