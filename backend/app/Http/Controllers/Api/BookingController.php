<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Models\Booking;
use App\Models\Package;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class BookingController extends Controller
{
    public function store(StoreBookingRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $slotKey = Booking::makeActiveSlotKey(
            $validated['preferred_date'],
            $validated['time_slot']
        );

        try {
            $booking = DB::transaction(function () use ($validated, $slotKey, $request): Booking {
                $alreadyBooked = Booking::query()
                    ->where('active_slot_key', $slotKey)
                    ->exists();

                if ($alreadyBooked) {
                    throw new \RuntimeException('SLOT_ALREADY_BOOKED');
                }

                $matchedPackage = ! empty($validated['package_slug'])
                    ? Package::where('slug', $validated['package_slug'])->first()
                    : Package::where('name', $validated['session_type'])->first();

                $booking = new Booking($validated);
                // Keep session_type and package_slug consistently synced server-side
                if ($matchedPackage) {
                    $booking->package_slug = $matchedPackage->slug;
                    $booking->session_type = $matchedPackage->name;
                }
                // Server-side authoritative fields (OWASP A06 / ASVS 5.0 7.2.3)
                $booking->reference_code = 'KV-'.strtoupper(bin2hex(random_bytes(5)));
                $booking->status = 'pending';
                $booking->package_price = (int) ($matchedPackage?->base_price ?? 0);
                $booking->addon_amount = 0;
                $booking->discount_amount = 0;
                $booking->amount_paid = 0;
                $booking->payment_status = 'unpaid';
                $booking->active_slot_key = $slotKey;
                $booking->ip_hash = hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'));
                $booking->save();

                return $booking;
            });
        } catch (\RuntimeException $e) {
            if ($e->getMessage() === 'SLOT_ALREADY_BOOKED') {
                return response()->json([
                    'message' => 'Slot pada tanggal dan jam sesi tersebut sudah terisi. Silakan pilih tanggal atau slot waktu lain.',
                    'code' => 'SLOT_UNAVAILABLE',
                ], 409);
            }
            throw $e;
        } catch (QueryException $e) {
            // Atomic DB unique constraint catches concurrent race conditions (OWASP A06)
            $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
            if ($sqlState === '23000' || str_contains(strtolower($e->getMessage()), 'unique')) {
                Log::warning('kavia.booking.slot_conflict_race', [
                    'slot_key' => $slotKey,
                ]);

                return response()->json([
                    'message' => 'Slot pada tanggal dan jam sesi tersebut baru saja dipesan orang lain. Silakan pilih slot waktu lain.',
                    'code' => 'SLOT_UNAVAILABLE',
                ], 409);
            }
            throw $e;
        }

        // Structured security/audit log without raw PII (OWASP A09 / ASVS 5.0 V16)
        Log::info('kavia.booking.created', [
            'reference_code' => $booking->reference_code,
            'city' => str_replace(["\r", "\n"], ' ', $booking->city),
            'session_type' => str_replace(["\r", "\n"], ' ', $booking->session_type),
            'preferred_date' => $booking->preferred_date?->toDateString(),
            'time_slot' => $booking->time_slot,
        ]);

        return response()->json([
            'message' => 'Permintaan reservasi berhasil dicatat. Slot Anda telah dikunci sementara sambil menunggu konfirmasi tim Kavia Graduation.',
            'booking' => [
                'reference_code' => $booking->reference_code,
                'city' => $booking->city,
                'session_type' => $booking->session_type,
                'preferred_date' => $booking->preferred_date?->toDateString(),
                'time_slot' => $booking->time_slot,
                'time_slot_label' => Booking::TIME_SLOTS[$booking->time_slot] ?? $booking->time_slot,
                'status' => $booking->status,
            ],
        ], 201);
    }
}
