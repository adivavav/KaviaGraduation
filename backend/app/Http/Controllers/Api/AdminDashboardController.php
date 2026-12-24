<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\FinanceEntry;
use App\Models\Package;
use App\Models\PortfolioItem;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminDashboardController extends Controller
{
    private const ALLOWED_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

    private const ALLOWED_PAYMENT_STATUSES = ['unpaid', 'dp_paid', 'paid', 'refunded'];

    private const ALLOWED_CATEGORIES = ['heritage', 'indoor', 'campus', 'solo', 'couple', 'group'];

    public function dashboard(Request $request): JsonResponse
    {
        $statusFilter = strtolower((string) $request->query('status', 'all'));
        $search = trim((string) $request->query('search', ''));

        $bookingsQuery = Booking::query()->orderByDesc('created_at');

        if (in_array($statusFilter, self::ALLOWED_STATUSES, true)) {
            $bookingsQuery->where('status', $statusFilter);
        }

        if ($search !== '') {
            $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $search).'%';
            $bookingsQuery->where(function ($q) use ($like): void {
                $q->where('reference_code', 'like', $like)
                    ->orWhere('full_name', 'like', $like)
                    ->orWhere('campus', 'like', $like)
                    ->orWhere('city', 'like', $like)
                    ->orWhere('whatsapp', 'like', $like);
            });
        }

        $mapBooking = static fn (Booking $b): array => [
            'id' => $b->id,
            'reference_code' => $b->reference_code,
            'full_name' => $b->full_name,
            'email' => $b->email,
            'whatsapp' => $b->whatsapp,
            'city' => $b->city,
            'campus' => $b->campus,
            'session_type' => $b->session_type,
            'package_slug' => $b->package_slug,
            'preferred_date' => $b->preferred_date->toDateString(),
            'time_slot' => $b->time_slot,
            'time_slot_label' => Booking::TIME_SLOTS[$b->time_slot] ?? $b->time_slot,
            'notes' => $b->notes,
            'status' => $b->status,
            'package_price' => (int) $b->package_price,
            'addon_amount' => (int) $b->addon_amount,
            'discount_amount' => (int) $b->discount_amount,
            'total_bill' => $b->totalBill(),
            'amount_paid' => (int) $b->amount_paid,
            'remaining_balance' => $b->remainingBalance(),
            'payment_status' => $b->payment_status ?: 'unpaid',
            'payment_method' => $b->payment_method,
            'paid_at' => $b->paid_at?->toIso8601String(),
            'created_at' => $b->created_at?->toIso8601String(),
        ];

        $bookings = $bookingsQuery->limit(300)->get()->map($mapBooking);

        // Unfiltered bookings for Schedule & Financial Report so Reservasi filters never leak across tabs
        $allBookings = Booking::query()->orderByDesc('created_at')->limit(500)->get();
        $allBookingsMapped = $allBookings->map($mapBooking);
        $grossRevenue = 0;
        $totalCollected = 0;
        $totalOutstanding = 0;
        $byPackage = [];

        foreach ($allBookings as $b) {
            if ($b->status === 'cancelled') {
                continue;
            }
            $bill = $b->totalBill();
            $paid = (int) $b->amount_paid;
            $rem = $b->remainingBalance();
            $grossRevenue += $bill;
            $totalCollected += $paid;
            $totalOutstanding += $rem;

            $pkgKey = $b->session_type ?: 'Lainnya';
            if (! isset($byPackage[$pkgKey])) {
                $byPackage[$pkgKey] = [
                    'package_name' => $pkgKey,
                    'order_count' => 0,
                    'gross_revenue' => 0,
                    'collected' => 0,
                    'outstanding' => 0,
                ];
            }
            $byPackage[$pkgKey]['order_count']++;
            $byPackage[$pkgKey]['gross_revenue'] += $bill;
            $byPackage[$pkgKey]['collected'] += $paid;
            $byPackage[$pkgKey]['outstanding'] += $rem;
        }

        $packages = Package::query()
            ->orderBy('sort_order')
            ->get([
                'id',
                'slug',
                'name',
                'tier_code',
                'summary',
                'duration_label',
                'deliverables',
                'price_label',
                'base_price',
                'city_coverage',
            ]);

        $portfolio = PortfolioItem::query()
            ->orderBy('sort_order')
            ->get([
                'id',
                'slug',
                'title',
                'category',
                'campus',
                'venue',
                'city',
                'image_path',
                'caption',
            ]);

        $financeEntries = FinanceEntry::query()
            ->orderByDesc('entry_date')
            ->orderByDesc('id')
            ->limit(500)
            ->get()
            ->map(fn (FinanceEntry $f): array => [
                'id' => $f->id,
                'entry_date' => $f->entry_date->toDateString(),
                'type' => $f->type,
                'category' => $f->category,
                'title' => $f->title,
                'amount' => (int) $f->amount,
                'payment_method' => $f->payment_method,
                'notes' => $f->notes,
                'created_at' => $f->created_at?->toIso8601String(),
            ]);

        $manualIncomeTotal = (int) FinanceEntry::where('type', 'income')->sum('amount');
        $manualExpenseTotal = (int) FinanceEntry::where('type', 'expense')->sum('amount');
        $netBalance = $totalCollected + $manualIncomeTotal - $manualExpenseTotal;

        return response()->json([
            'metrics' => [
                'total_bookings' => $allBookings->count(),
                'pending_bookings' => $allBookings->where('status', 'pending')->count(),
                'confirmed_bookings' => $allBookings->where('status', 'confirmed')->count(),
                'completed_bookings' => $allBookings->where('status', 'completed')->count(),
                'cancelled_bookings' => $allBookings->where('status', 'cancelled')->count(),
                'total_packages' => Package::count(),
                'total_portfolio' => PortfolioItem::count(),
                'gross_revenue' => $grossRevenue,
                'total_collected' => $totalCollected,
                'total_outstanding' => $totalOutstanding,
                'manual_income_total' => $manualIncomeTotal,
                'manual_expense_total' => $manualExpenseTotal,
                'net_balance' => $netBalance,
            ],
            'financial_by_package' => array_values($byPackage),
            'bookings' => $bookings,
            'all_bookings' => $allBookingsMapped,
            'finance_entries' => $financeEntries,
            'packages' => $packages,
            'portfolio' => $portfolio,
        ]);
    }

    public function storeOfflineBooking(Request $request): JsonResponse
    {
        $isBlock = (bool) $request->boolean('is_block', false);

        $validated = $request->validate([
            'is_block' => ['nullable', 'boolean'],
            'preferred_date' => ['required', 'date_format:Y-m-d'],
            'time_slot' => ['required', 'string', Rule::in(array_keys(Booking::TIME_SLOTS))],
            'full_name' => [$isBlock ? 'nullable' : 'required', 'string', 'max:120'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'max:160'],
            'city' => ['nullable', 'string', Rule::in(['Yogyakarta', 'Solo', 'Semarang'])],
            'campus' => ['nullable', 'string', 'max:120'],
            'session_type' => ['nullable', 'string', 'max:80'],
            'package_slug' => ['nullable', 'string', 'max:100'],
            'package_price' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'amount_paid' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'payment_status' => ['nullable', 'string', Rule::in(self::ALLOWED_PAYMENT_STATUSES)],
            'payment_method' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:600'],
        ]);

        $slotKey = Booking::makeActiveSlotKey($validated['preferred_date'], $validated['time_slot']);
        $clean = static fn (?string $val, string $fallback = ''): string => $val !== null && trim(strip_tags($val)) !== ''
            ? trim(strip_tags($val))
            : $fallback;

        $matchedPackage = ! empty($validated['package_slug'])
            ? Package::where('slug', $validated['package_slug'])->first()
            : null;

        try {
            $booking = DB::transaction(function () use ($validated, $isBlock, $slotKey, $clean, $matchedPackage, $request): Booking {
                if (Booking::where('active_slot_key', $slotKey)->exists()) {
                    abort(409, 'Slot pada tanggal dan jam tersebut sudah terisi. Kosongkan slot terlebih dahulu jika ingin menggantinya.');
                }

                $packagePrice = $isBlock
                    ? 0
                    : (array_key_exists('package_price', $validated) && $validated['package_price'] !== null
                        ? (int) $validated['package_price']
                        : (int) ($matchedPackage?->base_price ?? 275000));

                $amountPaid = $isBlock ? 0 : (int) ($validated['amount_paid'] ?? 0);
                $paymentStatus = $isBlock
                    ? 'paid'
                    : ($validated['payment_status'] ?? ($amountPaid >= $packagePrice && $packagePrice > 0 ? 'paid' : ($amountPaid > 0 ? 'dp_paid' : 'unpaid')));

                $booking = new Booking([
                    'full_name' => $isBlock
                        ? $clean($validated['full_name'] ?? null, 'Slot Ditutup Admin')
                        : $clean($validated['full_name'] ?? null, 'Klien Offline'),
                    'email' => $clean($validated['email'] ?? null, 'offline@kaviagraduation.id'),
                    'whatsapp' => preg_replace('/[^0-9+]/', '', (string) ($validated['whatsapp'] ?? '0800000000')) ?: '0800000000',
                    'city' => $validated['city'] ?? 'Yogyakarta',
                    'campus' => $isBlock
                        ? $clean($validated['campus'] ?? null, 'Jadwal Internal / Libur')
                        : $clean($validated['campus'] ?? null, 'Booking Offline'),
                    'session_type' => $isBlock
                        ? 'Slot Ditutup Admin'
                        : $clean($validated['session_type'] ?? null, $matchedPackage?->name ?? 'Personal Packages'),
                    'package_slug' => $isBlock ? null : ($matchedPackage?->slug ?? null),
                    'preferred_date' => $validated['preferred_date'],
                    'time_slot' => $validated['time_slot'],
                    'notes' => $clean($validated['notes'] ?? null, $isBlock ? 'Slot dikunci manual oleh admin.' : 'Pemesanan offline dicatat oleh admin.'),
                ]);

                $booking->reference_code = ($isBlock ? 'BLK-' : 'OFF-').strtoupper(bin2hex(random_bytes(4)));
                $booking->status = 'confirmed';
                $booking->package_price = $packagePrice;
                $booking->addon_amount = 0;
                $booking->discount_amount = 0;
                $booking->amount_paid = $amountPaid;
                $booking->payment_status = $paymentStatus;
                $booking->payment_method = $isBlock ? null : $clean($validated['payment_method'] ?? null, 'Cash / Offline');
                $booking->paid_at = $amountPaid > 0 ? now() : null;
                $booking->active_slot_key = $slotKey;
                $booking->ip_hash = hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'));
                $booking->save();

                return $booking;
            });
        } catch (QueryException $e) {
            if ($this->isUniqueConstraintViolation($e)) {
                return response()->json([
                    'message' => 'Slot pada tanggal dan jam tersebut sudah terisi.',
                ], 409);
            }
            throw $e;
        }

        return response()->json([
            'message' => $isBlock
                ? 'Slot berhasil ditutup pada kalender publik.'
                : "Booking offline {$booking->reference_code} berhasil dicatat dan slot dikunci.",
            'booking' => [
                'id' => $booking->id,
                'reference_code' => $booking->reference_code,
                'preferred_date' => $booking->preferred_date->toDateString(),
                'time_slot' => $booking->time_slot,
                'status' => $booking->status,
            ],
        ], 201);
    }

    public function updateBookingStatus(Request $request, Booking $booking): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(self::ALLOWED_STATUSES)],
        ], [
            'status.in' => 'Status reservasi harus salah satu dari: pending, confirmed, completed, atau cancelled.',
        ]);

        $newStatus = $validated['status'];
        $dateString = $booking->preferred_date->toDateString();
        $slotKey = $newStatus === 'cancelled'
            ? null
            : Booking::makeActiveSlotKey($dateString, $booking->time_slot);

        try {
            DB::transaction(function () use ($booking, $newStatus, $slotKey): void {
                if ($slotKey !== null) {
                    $conflict = Booking::query()
                        ->where('active_slot_key', $slotKey)
                        ->where('id', '!=', $booking->id)
                        ->exists();

                    if ($conflict) {
                        abort(409, 'Slot tanggal dan waktu ini sudah diambil oleh reservasi aktif lain.');
                    }
                }

                $booking->forceFill([
                    'status' => $newStatus,
                    'active_slot_key' => $slotKey,
                ])->save();
            });
        } catch (QueryException $e) {
            if ($this->isUniqueConstraintViolation($e)) {
                return response()->json([
                    'message' => 'Slot tanggal dan waktu ini sudah diambil oleh reservasi aktif lain.',
                ], 409);
            }
            throw $e;
        }

        return response()->json([
            'message' => $newStatus === 'cancelled'
                ? 'Reservasi dibatalkan dan slot jadwal dibuka kembali.'
                : 'Status reservasi berhasil diperbarui.',
            'booking' => [
                'id' => $booking->id,
                'reference_code' => $booking->reference_code,
                'status' => $booking->status,
                'active_slot_key' => $booking->active_slot_key,
            ],
        ]);
    }

    public function updateBookingPayment(Request $request, Booking $booking): JsonResponse
    {
        $validated = $request->validate([
            'package_price' => ['required', 'integer', 'min:0', 'max:100000000'],
            'addon_amount' => ['required', 'integer', 'min:0', 'max:100000000'],
            'discount_amount' => ['required', 'integer', 'min:0', 'max:100000000'],
            'amount_paid' => ['required', 'integer', 'min:0', 'max:100000000'],
            'payment_status' => ['required', 'string', Rule::in(self::ALLOWED_PAYMENT_STATUSES)],
            'payment_method' => ['nullable', 'string', 'max:40'],
        ]);

        $method = isset($validated['payment_method'])
            ? trim(strip_tags((string) $validated['payment_method']))
            : null;

        $booking->forceFill([
            'package_price' => $validated['package_price'],
            'addon_amount' => $validated['addon_amount'],
            'discount_amount' => $validated['discount_amount'],
            'amount_paid' => $validated['amount_paid'],
            'payment_status' => $validated['payment_status'],
            'payment_method' => $method !== '' ? $method : null,
            'paid_at' => $validated['amount_paid'] > 0 ? ($booking->paid_at ?? now()) : null,
        ])->save();

        return response()->json([
            'message' => "Pembayaran reservasi {$booking->reference_code} berhasil disimpan.",
            'booking' => [
                'id' => $booking->id,
                'reference_code' => $booking->reference_code,
                'total_bill' => $booking->totalBill(),
                'amount_paid' => (int) $booking->amount_paid,
                'remaining_balance' => $booking->remainingBalance(),
                'payment_status' => $booking->payment_status,
                'payment_method' => $booking->payment_method,
            ],
        ]);
    }

    public function updateBooking(Request $request, Booking $booking): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'city' => ['required', 'string', Rule::in(['Yogyakarta', 'Solo', 'Semarang'])],
            'campus' => ['required', 'string', 'min:2', 'max:120'],
            'notes' => ['nullable', 'string', 'max:600'],
        ]);

        $booking->forceFill([
            'full_name' => trim(strip_tags($validated['full_name'])),
            'whatsapp' => preg_replace('/[^0-9+]/', '', $validated['whatsapp']) ?: $booking->whatsapp,
            'city' => $validated['city'],
            'campus' => trim(strip_tags($validated['campus'])),
            'notes' => isset($validated['notes']) ? trim(strip_tags((string) $validated['notes'])) : null,
        ])->save();

        return response()->json([
            'message' => "Detail reservasi {$booking->reference_code} berhasil diperbarui.",
            'booking' => $booking->only(['id', 'reference_code', 'full_name', 'whatsapp', 'city', 'campus', 'notes']),
        ]);
    }

    public function deleteBooking(Booking $booking): JsonResponse
    {
        $ref = $booking->reference_code;
        $booking->delete();

        return response()->json([
            'message' => "Reservasi {$ref} berhasil dihapus dan slot jadwal dilepas.",
        ]);
    }

    public function storePackage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'tier_code' => ['required', 'string', 'min:2', 'max:60'],
            'duration_label' => ['required', 'string', 'min:2', 'max:60'],
            'price_label' => ['required', 'string', 'min:3', 'max:80'],
            'base_price' => ['required', 'integer', 'min:0', 'max:100000000'],
            'summary' => ['required', 'string', 'min:5', 'max:400'],
            'deliverables' => ['nullable', 'array', 'max:10'],
            'deliverables.*' => ['string', 'max:140'],
        ]);

        $name = trim(strip_tags($validated['name']));
        $baseSlug = Str::slug($name) ?: 'paket-wisuda';
        $slug = $baseSlug;
        $counter = 2;
        while (Package::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $deliverables = array_values(array_filter(array_map(
            static fn (string $line): string => trim(strip_tags($line)),
            $validated['deliverables'] ?? ['60 Menit Unlimited Shoot', '1 Lokasi Sesi', 'All File On Drive']
        )));

        $pkg = Package::create([
            'slug' => $slug,
            'name' => $name,
            'tier_code' => strtoupper(trim(strip_tags($validated['tier_code']))),
            'summary' => trim(strip_tags($validated['summary'])),
            'duration_label' => trim(strip_tags($validated['duration_label'])),
            'deliverables' => $deliverables,
            'price_label' => trim(strip_tags($validated['price_label'])),
            'base_price' => (int) $validated['base_price'],
            'city_coverage' => 'Yogyakarta, Solo, Semarang',
            'is_highlighted' => false,
            'sort_order' => ((int) Package::max('sort_order')) + 1,
        ]);

        return response()->json([
            'message' => "Paket {$pkg->name} berhasil ditambahkan.",
            'package' => $pkg,
        ], 201);
    }

    public function updatePackage(Request $request, Package $package): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'tier_code' => ['nullable', 'string', 'min:2', 'max:60'],
            'duration_label' => ['nullable', 'string', 'min:2', 'max:60'],
            'price_label' => ['required', 'string', 'min:3', 'max:80'],
            'base_price' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'summary' => ['required', 'string', 'min:5', 'max:400'],
            'deliverables' => ['nullable', 'array', 'max:10'],
            'deliverables.*' => ['string', 'max:140'],
        ]);

        $updates = [
            'name' => trim(strip_tags($validated['name'])),
            'price_label' => trim(strip_tags($validated['price_label'])),
            'base_price' => array_key_exists('base_price', $validated) && $validated['base_price'] !== null
                ? (int) $validated['base_price']
                : $package->base_price,
            'summary' => trim(strip_tags($validated['summary'])),
        ];

        if (! empty($validated['tier_code'])) {
            $updates['tier_code'] = strtoupper(trim(strip_tags($validated['tier_code'])));
        }
        if (! empty($validated['duration_label'])) {
            $updates['duration_label'] = trim(strip_tags($validated['duration_label']));
        }
        if (array_key_exists('deliverables', $validated) && is_array($validated['deliverables'])) {
            $updates['deliverables'] = array_values(array_filter(array_map(
                static fn (string $line): string => trim(strip_tags($line)),
                $validated['deliverables']
            )));
        }

        $package->forceFill($updates)->save();

        return response()->json([
            'message' => 'Detail paket berhasil diperbarui.',
            'package' => $package->only(['id', 'slug', 'name', 'tier_code', 'duration_label', 'price_label', 'base_price', 'summary', 'deliverables']),
        ]);
    }

    public function deletePackage(Package $package): JsonResponse
    {
        $name = $package->name;
        $package->delete();

        return response()->json([
            'message' => "Paket {$name} berhasil dihapus.",
        ]);
    }

    public function storePortfolioItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:120'],
            'category' => ['required', 'string', Rule::in(self::ALLOWED_CATEGORIES)],
            'campus' => ['required', 'string', 'min:2', 'max:120'],
            'venue' => ['required', 'string', 'min:2', 'max:120'],
            'city' => ['required', 'string', Rule::in(['Yogyakarta', 'Solo', 'Semarang'])],
            'caption' => ['nullable', 'string', 'max:300'],
            'image_path' => ['nullable', 'string', 'max:255'],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $imagePath = '/images/kavia/ig-feed-1.jpg';
        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
            if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                $ext = 'jpg';
            }
            $uploadDir = public_path('uploads/portfolio');
            File::ensureDirectoryExists($uploadDir);
            $filename = 'kavia-'.bin2hex(random_bytes(8)).'.'.$ext;
            $file->move($uploadDir, $filename);
            $imagePath = '/uploads/portfolio/'.$filename;
        } elseif (! empty($validated['image_path']) && str_starts_with($validated['image_path'], '/images/')) {
            $imagePath = trim($validated['image_path']);
        }

        $title = trim(strip_tags($validated['title']));
        $baseSlug = Str::slug($title) ?: 'kavia-photo';
        $slug = $baseSlug;
        $counter = 2;
        while (PortfolioItem::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $item = PortfolioItem::create([
            'slug' => $slug,
            'title' => $title,
            'category' => $validated['category'],
            'campus' => trim(strip_tags($validated['campus'])),
            'venue' => trim(strip_tags($validated['venue'])),
            'city' => $validated['city'],
            'image_path' => $imagePath,
            'alt_text' => "{$title} oleh Kavia Graduation",
            'caption' => isset($validated['caption']) && trim($validated['caption']) !== ''
                ? trim(strip_tags($validated['caption']))
                : null,
            'featured' => true,
            'sort_order' => ((int) PortfolioItem::max('sort_order')) + 1,
        ]);

        return response()->json([
            'message' => "Foto portofolio {$item->title} berhasil ditambahkan.",
            'item' => $item,
        ], 201);
    }

    public function updatePortfolioItem(Request $request, PortfolioItem $portfolioItem): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:120'],
            'category' => ['required', 'string', Rule::in(self::ALLOWED_CATEGORIES)],
            'campus' => ['required', 'string', 'min:2', 'max:120'],
            'venue' => ['required', 'string', 'min:2', 'max:120'],
            'city' => ['required', 'string', Rule::in(['Yogyakarta', 'Solo', 'Semarang'])],
            'caption' => ['nullable', 'string', 'max:300'],
        ]);

        $portfolioItem->forceFill([
            'title' => trim(strip_tags($validated['title'])),
            'category' => $validated['category'],
            'campus' => trim(strip_tags($validated['campus'])),
            'venue' => trim(strip_tags($validated['venue'])),
            'city' => $validated['city'],
            'caption' => array_key_exists('caption', $validated)
                ? trim(strip_tags((string) ($validated['caption'] ?? '')))
                : $portfolioItem->caption,
        ])->save();

        return response()->json([
            'message' => 'Item portofolio berhasil diperbarui.',
            'item' => $portfolioItem->only(['id', 'slug', 'title', 'category', 'campus', 'venue', 'city', 'caption']),
        ]);
    }

    public function deletePortfolioItem(PortfolioItem $portfolioItem): JsonResponse
    {
        $title = $portfolioItem->title;
        if (str_starts_with($portfolioItem->image_path, '/uploads/portfolio/')) {
            $fullPath = public_path(ltrim($portfolioItem->image_path, '/'));
            if (File::exists($fullPath)) {
                File::delete($fullPath);
            }
        }
        $portfolioItem->delete();

        return response()->json([
            'message' => "Foto portofolio {$title} berhasil dihapus.",
        ]);
    }

    public function storeFinanceEntry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'type' => ['required', 'string', Rule::in(['income', 'expense'])],
            'category' => ['required', 'string', 'min:2', 'max:60'],
            'title' => ['required', 'string', 'min:2', 'max:140'],
            'amount' => ['required', 'integer', 'min:1', 'max:500000000'],
            'payment_method' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $entry = FinanceEntry::create([
            'entry_date' => $validated['entry_date'],
            'type' => $validated['type'],
            'category' => trim(strip_tags($validated['category'])),
            'title' => trim(strip_tags($validated['title'])),
            'amount' => (int) $validated['amount'],
            'payment_method' => isset($validated['payment_method']) && trim((string) $validated['payment_method']) !== ''
                ? trim(strip_tags((string) $validated['payment_method']))
                : 'Cash',
            'notes' => isset($validated['notes']) && trim((string) $validated['notes']) !== ''
                ? trim(strip_tags((string) $validated['notes']))
                : null,
        ]);

        return response()->json([
            'message' => $entry->type === 'income'
                ? "Pemasukan manual \"{$entry->title}\" berhasil dicatat."
                : "Pengeluaran \"{$entry->title}\" berhasil dicatat.",
            'entry' => [
                'id' => $entry->id,
                'entry_date' => $entry->entry_date->toDateString(),
                'type' => $entry->type,
                'category' => $entry->category,
                'title' => $entry->title,
                'amount' => (int) $entry->amount,
                'payment_method' => $entry->payment_method,
                'notes' => $entry->notes,
            ],
        ], 201);
    }

    public function updateFinanceEntry(Request $request, FinanceEntry $financeEntry): JsonResponse
    {
        $validated = $request->validate([
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'type' => ['required', 'string', Rule::in(['income', 'expense'])],
            'category' => ['required', 'string', 'min:2', 'max:60'],
            'title' => ['required', 'string', 'min:2', 'max:140'],
            'amount' => ['required', 'integer', 'min:1', 'max:500000000'],
            'payment_method' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $financeEntry->forceFill([
            'entry_date' => $validated['entry_date'],
            'type' => $validated['type'],
            'category' => trim(strip_tags($validated['category'])),
            'title' => trim(strip_tags($validated['title'])),
            'amount' => (int) $validated['amount'],
            'payment_method' => isset($validated['payment_method']) && trim((string) $validated['payment_method']) !== ''
                ? trim(strip_tags((string) $validated['payment_method']))
                : null,
            'notes' => isset($validated['notes']) && trim((string) $validated['notes']) !== ''
                ? trim(strip_tags((string) $validated['notes']))
                : null,
        ])->save();

        return response()->json([
            'message' => "Transaksi kas \"{$financeEntry->title}\" berhasil diperbarui.",
            'entry' => [
                'id' => $financeEntry->id,
                'entry_date' => $financeEntry->entry_date->toDateString(),
                'type' => $financeEntry->type,
                'category' => $financeEntry->category,
                'title' => $financeEntry->title,
                'amount' => (int) $financeEntry->amount,
                'payment_method' => $financeEntry->payment_method,
                'notes' => $financeEntry->notes,
            ],
        ]);
    }

    public function deleteFinanceEntry(FinanceEntry $financeEntry): JsonResponse
    {
        $title = $financeEntry->title;
        $financeEntry->delete();

        return response()->json([
            'message' => "Transaksi kas \"{$title}\" berhasil dihapus.",
        ]);
    }

    private function isUniqueConstraintViolation(QueryException $e): bool
    {
        $sqlState = (string) ($e->errorInfo[0] ?? '');
        $driverCode = (int) ($e->errorInfo[1] ?? 0);

        return $sqlState === '23000' || $sqlState === '23505' || $driverCode === 19 || $driverCode === 1062;
    }
}
