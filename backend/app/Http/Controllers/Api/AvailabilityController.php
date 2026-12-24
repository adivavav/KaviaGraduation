<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AvailabilityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $monthParam = (string) $request->query('month', now()->format('Y-m'));

        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $monthParam)) {
            return response()->json([
                'message' => 'Format bulan harus YYYY-MM.',
            ], 422);
        }

        $startOfMonth = Carbon::createFromFormat('Y-m-d', $monthParam.'-01')->startOfDay();
        $endOfMonth = $startOfMonth->copy()->endOfMonth();

        // Only return anonymized date & slot codes — never PII (OWASP A01 / A04)
        $activeBookings = Booking::query()
            ->whereIn('status', Booking::ACTIVE_STATUSES)
            ->whereDate('preferred_date', '>=', $startOfMonth->toDateString())
            ->whereDate('preferred_date', '<=', $endOfMonth->toDateString())
            ->get(['preferred_date', 'time_slot']);

        $bookedByDate = [];
        foreach ($activeBookings as $row) {
            $dateKey = $row->preferred_date->toDateString();
            $bookedByDate[$dateKey] ??= [];
            if (! in_array($row->time_slot, $bookedByDate[$dateKey], true)) {
                $bookedByDate[$dateKey][] = $row->time_slot;
            }
        }

        $totalSlotsPerDay = count(Booking::TIME_SLOTS);
        $fullDates = [];
        foreach ($bookedByDate as $dateKey => $slots) {
            if (count($slots) >= $totalSlotsPerDay) {
                $fullDates[] = $dateKey;
            }
        }

        $slotDefinitions = [];
        foreach (Booking::TIME_SLOTS as $code => $label) {
            $slotDefinitions[] = [
                'code' => $code,
                'label' => $label,
            ];
        }

        return response()->json([
            'month' => $monthParam,
            'today' => now()->toDateString(),
            'slots' => $slotDefinitions,
            'booked_by_date' => (object) $bookedByDate,
            'full_dates' => $fullDates,
        ]);
    }
}
