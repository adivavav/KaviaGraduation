<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('time_slot', 20)->default('pagi')->after('preferred_date');
            $table->string('active_slot_key', 40)->nullable()->unique()->after('status');
        });

        // Backfill active_slot_key for existing active bookings
        $existing = DB::table('bookings')->get(['id', 'preferred_date', 'time_slot', 'status']);
        foreach ($existing as $row) {
            if (in_array($row->status, ['pending', 'confirmed'], true)) {
                $dateStr = substr((string) $row->preferred_date, 0, 10);
                $slot = $row->time_slot ?: 'pagi';
                DB::table('bookings')
                    ->where('id', $row->id)
                    ->update(['active_slot_key' => $dateStr.'|'.$slot]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropUnique(['active_slot_key']);
            $table->dropColumn(['time_slot', 'active_slot_key']);
        });
    }
};
