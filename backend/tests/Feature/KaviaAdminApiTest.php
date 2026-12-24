<?php

namespace Tests\Feature;

use Database\Seeders\KaviaAdminSeeder;
use Database\Seeders\KaviaCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KaviaAdminApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_endpoints_reject_unauthenticated_requests(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/v1/admin/me')->assertUnauthorized();
    }

    public function test_admin_login_manage_booking_release_slot_and_logout(): void
    {
        $this->seed(KaviaCatalogSeeder::class);
        $this->seed(KaviaAdminSeeder::class);

        // Wrong password must return 401
        $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@kaviagraduation.id',
            'password' => 'WrongPassword123!',
        ])->assertUnauthorized();

        // Valid login
        $login = $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@kaviagraduation.id',
            'password' => 'KaviaAdmin#2026',
        ]);

        $login->assertOk()->assertJsonStructure(['token', 'expires_at', 'admin' => ['name', 'email']]);
        $token = (string) $login->json('token');

        // Create a public booking first
        $targetDate = now()->addDays(12)->toDateString();
        $bookingRes = $this->postJson('/api/v1/bookings', [
            'full_name' => 'Ayu Lestari',
            'email' => 'ayu@example.com',
            'whatsapp' => '081234567890',
            'city' => 'Yogyakarta',
            'campus' => 'UGM',
            'session_type' => 'Personal Packages',
            'package_slug' => 'personal-packages',
            'preferred_date' => $targetDate,
            'time_slot' => 'pagi',
        ])->assertCreated();

        // Dashboard returns the booking and metrics
        $dash = $this->withToken($token)->getJson('/api/v1/admin/dashboard');
        $dash->assertOk()
            ->assertJsonPath('metrics.total_bookings', 1)
            ->assertJsonPath('metrics.pending_bookings', 1)
            ->assertJsonCount(1, 'bookings')
            ->assertJsonCount(5, 'packages');

        $bookingId = (int) $dash->json('bookings.0.id');

        // Confirm booking & record DP 50% + add-on payment
        $this->withToken($token)
            ->patchJson("/api/v1/admin/bookings/{$bookingId}/status", ['status' => 'confirmed'])
            ->assertOk()
            ->assertJsonPath('booking.status', 'confirmed');

        $this->withToken($token)
            ->patchJson("/api/v1/admin/bookings/{$bookingId}/payment", [
                'package_price' => 275000,
                'addon_amount' => 50000,
                'discount_amount' => 0,
                'amount_paid' => 162500,
                'payment_status' => 'dp_paid',
                'payment_method' => 'Transfer BCA',
            ])
            ->assertOk()
            ->assertJsonPath('booking.total_bill', 325000)
            ->assertJsonPath('booking.remaining_balance', 162500)
            ->assertJsonPath('booking.payment_status', 'dp_paid');

        // Dashboard returns both filtered bookings and complete all_bookings
        $filteredDash = $this->withToken($token)->getJson('/api/v1/admin/dashboard?status=pending');
        $filteredDash->assertOk()
            ->assertJsonCount(0, 'bookings')
            ->assertJsonCount(1, 'all_bookings');

        $this->withToken($token)->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('metrics.gross_revenue', 325000)
            ->assertJsonPath('metrics.total_collected', 162500)
            ->assertJsonPath('metrics.total_outstanding', 162500);

        // Cancel booking -> must release active_slot_key so public can book that slot again
        $this->withToken($token)
            ->patchJson("/api/v1/admin/bookings/{$bookingId}/status", ['status' => 'cancelled'])
            ->assertOk()
            ->assertJsonPath('booking.status', 'cancelled')
            ->assertJsonPath('booking.active_slot_key', null);

        $rebook = $this->postJson('/api/v1/bookings', [
            'full_name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'whatsapp' => '081234567899',
            'city' => 'Yogyakarta',
            'campus' => 'UNY',
            'session_type' => 'Personal Packages',
            'package_slug' => 'personal-packages',
            'preferred_date' => $targetDate,
            'time_slot' => 'pagi',
        ]);
        $rebook->assertCreated();

        // Admin records an offline booking on sore slot -> locks slot on public availability
        $offlineRes = $this->withToken($token)->postJson('/api/v1/admin/bookings/offline', [
            'preferred_date' => $targetDate,
            'time_slot' => 'sore',
            'full_name' => 'Dimas Offline',
            'whatsapp' => '081399998888',
            'city' => 'Yogyakarta',
            'campus' => 'UII',
            'package_slug' => 'family-packages',
            'amount_paid' => 150000,
            'payment_status' => 'dp_paid',
            'payment_method' => 'Cash',
        ]);
        $offlineRes->assertCreated()->assertJsonPath('booking.time_slot', 'sore');

        // Public cannot double-book that offline slot
        $this->postJson('/api/v1/bookings', [
            'full_name' => 'Rina Online',
            'email' => 'rina@example.com',
            'whatsapp' => '081234567800',
            'city' => 'Yogyakarta',
            'campus' => 'UGM',
            'session_type' => 'Personal Packages',
            'package_slug' => 'personal-packages',
            'preferred_date' => $targetDate,
            'time_slot' => 'sore',
        ])->assertStatus(409);

        // Update booking details (U in Booking CRUD)
        $offlineId = (int) $offlineRes->json('booking.id');
        $this->withToken($token)->patchJson("/api/v1/admin/bookings/{$offlineId}", [
            'full_name' => 'Dimas Offline Edited',
            'whatsapp' => '081399997777',
            'city' => 'Solo',
            'campus' => 'UNS',
            'notes' => 'Update lokasi ke UNS',
        ])->assertOk()->assertJsonPath('booking.full_name', 'Dimas Offline Edited');

        // Full Package CRUD (Create -> Update -> Delete)
        $pkgCreate = $this->withToken($token)->postJson('/api/v1/admin/packages', [
            'name' => 'VIP Cinematic Grad',
            'tier_code' => 'VIP SESSION',
            'duration_label' => '90 Menit',
            'price_label' => 'Start from Rp 750.000',
            'base_price' => 750000,
            'summary' => 'Paket VIP foto dan video sinematik wisuda.',
            'deliverables' => ['90 Menit Unlimited Shoot', 'All File On Drive', '40 File Edit'],
        ])->assertCreated();
        $pkgId = (int) $pkgCreate->json('package.id');

        $this->withToken($token)->patchJson("/api/v1/admin/packages/{$pkgId}", [
            'name' => 'VIP Cinematic Pro',
            'price_label' => 'Start from Rp 800.000',
            'base_price' => 800000,
            'summary' => 'Paket VIP foto dan video sinematik wisuda edisi pro.',
        ])->assertOk()->assertJsonPath('package.name', 'VIP Cinematic Pro');

        $this->withToken($token)->deleteJson("/api/v1/admin/packages/{$pkgId}")->assertOk();

        // Full Portfolio CRUD (Create -> Update -> Delete)
        $portCreate = $this->withToken($token)->postJson('/api/v1/admin/portfolio', [
            'title' => 'Taman Sari Sunset',
            'category' => 'heritage',
            'campus' => 'UGM',
            'venue' => 'Taman Sari',
            'city' => 'Yogyakarta',
            'image_path' => '/images/kavia/ig-feed-1.jpg',
        ])->assertCreated();
        $portId = (int) $portCreate->json('item.id');

        $this->withToken($token)->patchJson("/api/v1/admin/portfolio/{$portId}", [
            'title' => 'Taman Sari Golden Hour',
            'category' => 'heritage',
            'campus' => 'UGM',
            'venue' => 'Taman Sari Yogyakarta',
            'city' => 'Yogyakarta',
        ])->assertOk()->assertJsonPath('item.title', 'Taman Sari Golden Hour');

        $this->withToken($token)->deleteJson("/api/v1/admin/portfolio/{$portId}")->assertOk();

        // Manual Finance Entry CRUD (Income & Expense + Net Balance recap)
        $incRes = $this->withToken($token)->postJson('/api/v1/admin/finance-entries', [
            'entry_date' => $targetDate,
            'type' => 'income',
            'category' => 'Cetak Foto / Album',
            'title' => 'Cetak Album Wisuda Ekstra',
            'amount' => 100000,
            'payment_method' => 'Cash',
        ])->assertCreated();
        $incId = (int) $incRes->json('entry.id');

        $expRes = $this->withToken($token)->postJson('/api/v1/admin/finance-entries', [
            'entry_date' => $targetDate,
            'type' => 'expense',
            'category' => 'Transport & Bensin',
            'title' => 'Bensin & Parkir Lokasi UGM',
            'amount' => 45000,
            'payment_method' => 'Cash',
        ])->assertCreated();
        $expId = (int) $expRes->json('entry.id');

        $this->withToken($token)->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('metrics.manual_income_total', 100000)
            ->assertJsonPath('metrics.manual_expense_total', 45000);

        $this->withToken($token)->patchJson("/api/v1/admin/finance-entries/{$expId}", [
            'entry_date' => $targetDate,
            'type' => 'expense',
            'category' => 'Transport & Bensin',
            'title' => 'Bensin & Parkir Lokasi UGM (Update)',
            'amount' => 50000,
            'payment_method' => 'QRIS',
        ])->assertOk()->assertJsonPath('entry.amount', 50000);

        $this->withToken($token)->deleteJson("/api/v1/admin/finance-entries/{$incId}")->assertOk();
        $this->withToken($token)->deleteJson("/api/v1/admin/finance-entries/{$expId}")->assertOk();

        // Logout revokes token immediately
        $this->withToken($token)->postJson('/api/v1/admin/logout')->assertOk();
        $this->withToken($token)->getJson('/api/v1/admin/me')->assertUnauthorized();
    }

    public function test_admin_forgot_reset_and_change_password_flow(): void
    {
        $this->seed(KaviaAdminSeeder::class);

        // Login first to verify old session gets revoked after password reset
        $loginRes = $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@kaviagraduation.id',
            'password' => 'KaviaAdmin#2026',
        ])->assertOk();
        $oldToken = $loginRes->json('token');

        // Unknown email still returns neutral 200 without leaking reset code
        $unknownRes = $this->postJson('/api/v1/admin/forgot-password', [
            'email' => 'unknown@example.com',
        ])->assertOk();
        $this->assertNull($unknownRes->json('dev_reset_code'));

        // Registered admin email generates 6-digit code in testing env
        $forgotRes = $this->postJson('/api/v1/admin/forgot-password', [
            'email' => 'admin@kaviagraduation.id',
        ])->assertOk();
        $code = $forgotRes->json('dev_reset_code');
        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $code);

        // Wrong code is rejected
        $this->postJson('/api/v1/admin/reset-password', [
            'email' => 'admin@kaviagraduation.id',
            'code' => '000000',
            'password' => 'KaviaBaru#2026',
            'password_confirmation' => 'KaviaBaru#2026',
        ])->assertStatus(422);

        // Valid code resets password & revokes old sessions
        $this->postJson('/api/v1/admin/reset-password', [
            'email' => 'admin@kaviagraduation.id',
            'code' => $code,
            'password' => 'KaviaBaru#2026',
            'password_confirmation' => 'KaviaBaru#2026',
        ])->assertOk();

        // Old token is invalidated
        $this->withToken($oldToken)->getJson('/api/v1/admin/me')->assertUnauthorized();

        // Old password fails, new password succeeds
        $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@kaviagraduation.id',
            'password' => 'KaviaAdmin#2026',
        ])->assertUnauthorized();

        $newLogin = $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@kaviagraduation.id',
            'password' => 'KaviaBaru#2026',
        ])->assertOk();
        $newToken = $newLogin->json('token');

        // Authenticated change-password restores password cleanly
        $this->withToken($newToken)->postJson('/api/v1/admin/change-password', [
            'current_password' => 'KaviaBaru#2026',
            'new_password' => 'KaviaAdmin#2026',
            'new_password_confirmation' => 'KaviaAdmin#2026',
        ])->assertOk();
    }
}
