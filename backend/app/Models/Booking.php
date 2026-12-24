<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    public const TIME_SLOTS = [
        'pagi' => 'Pagi (07:00 - 10:00)',
        'siang' => 'Siang (11:00 - 14:00)',
        'sore' => 'Sore (15:00 - 18:00)',
    ];

    public const ACTIVE_STATUSES = ['pending', 'confirmed'];

    // status, reference_code, active_slot_key, and ip_hash are assigned server-side only (OWASP A06)
    protected $fillable = [
        'full_name',
        'email',
        'whatsapp',
        'city',
        'campus',
        'session_type',
        'package_slug',
        'preferred_date',
        'time_slot',
        'notes',
    ];

    protected $hidden = [
        'ip_hash',
        'active_slot_key',
    ];

    protected $casts = [
        'preferred_date' => 'date',
        'package_price' => 'integer',
        'addon_amount' => 'integer',
        'discount_amount' => 'integer',
        'amount_paid' => 'integer',
        'paid_at' => 'datetime',
    ];

    public function totalBill(): int
    {
        return max(0, (int) $this->package_price + (int) $this->addon_amount - (int) $this->discount_amount);
    }

    public function remainingBalance(): int
    {
        if ($this->status === 'cancelled' || $this->payment_status === 'refunded') {
            return 0;
        }

        return max(0, $this->totalBill() - (int) $this->amount_paid);
    }

    public static function makeActiveSlotKey(string $date, string $slot): string
    {
        return substr($date, 0, 10).'|'.strtolower($slot);
    }
}
