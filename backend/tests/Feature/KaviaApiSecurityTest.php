<?php

namespace Tests\Feature;

use Database\Seeders\KaviaCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KaviaApiSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_returns_seeded_items_and_security_headers(): void
    {
        $this->seed(KaviaCatalogSeeder::class);

        $response = $this->getJson('/api/v1/catalog');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertJsonPath('brand.name', 'Kavia Graduation')
            ->assertJsonMissingPath('brand.linktree')
            ->assertJsonCount(6, 'portfolio')
            ->assertJsonCount(5, 'packages')
            ->assertJsonCount(3, 'addons');
    }

    public function test_booking_enforces_server_side_status_and_sanitizes_input(): void
    {
        $this->seed(KaviaCatalogSeeder::class);
        $targetDate = now()->addDays(10)->toDateString();

        $response = $this->postJson('/api/v1/bookings', [
            'full_name' => '<b>Nadia Putri</b>',
            'email' => 'NADIA@EXAMPLE.COM',
            'whatsapp' => '0812-3456-7890',
            'city' => 'Yogyakarta',
            'campus' => 'Universitas Negeri Yogyakarta',
            'session_type' => 'Personal Packages',
            'package_slug' => 'personal-packages',
            'preferred_date' => $targetDate,
            'time_slot' => 'pagi',
            'notes' => '<script>alert(1)</script>Sesi pagi di gedung rektorat',
            'status' => 'confirmed', // Attempted privilege/state tampering
        ]);

        $response->assertCreated()
            ->assertJsonPath('booking.status', 'pending')
            ->assertJsonPath('booking.time_slot', 'pagi');

        $this->assertDatabaseHas('bookings', [
            'full_name' => 'Nadia Putri',
            'email' => 'nadia@example.com',
            'whatsapp' => '081234567890',
            'time_slot' => 'pagi',
            'status' => 'pending',
            'active_slot_key' => $targetDate.'|pagi',
        ]);
    }

    public function test_double_booking_same_date_and_slot_is_rejected_with_409_conflict(): void
    {
        $this->seed(KaviaCatalogSeeder::class);
        $targetDate = now()->addDays(14)->toDateString();

        $payload = [
            'full_name' => 'Raka Pratama',
            'email' => 'raka@example.com',
            'whatsapp' => '081234567891',
            'city' => 'Yogyakarta',
            'campus' => 'UGM',
            'session_type' => 'Personal Packages',
            'package_slug' => 'personal-packages',
            'preferred_date' => $targetDate,
            'time_slot' => 'pagi',
        ];

        $this->postJson('/api/v1/bookings', $payload)->assertCreated();

        // Second booking for the exact same date & time_slot must be rejected with 409
        $duplicate = $this->postJson('/api/v1/bookings', array_merge($payload, [
            'full_name' => 'Sinta Dewi',
            'email' => 'sinta@example.com',
        ]));

        $duplicate->assertStatus(409)
            ->assertJsonPath('code', 'SLOT_UNAVAILABLE');

        // Different time_slot on the same date is still allowed
        $differentSlot = $this->postJson('/api/v1/bookings', array_merge($payload, [
            'full_name' => 'Sinta Dewi',
            'email' => 'sinta@example.com',
            'time_slot' => 'siang',
        ]));

        $differentSlot->assertCreated()
            ->assertJsonPath('booking.time_slot', 'siang');

        // Availability endpoint reports booked slots without leaking PII
        $month = substr($targetDate, 0, 7);
        $avail = $this->getJson('/api/v1/availability?month='.$month);
        $avail->assertOk()
            ->assertJsonPath('month', $month)
            ->assertJsonMissing(['raka@example.com', 'Raka Pratama']);

        $bookedSlots = $avail->json("booked_by_date.{$targetDate}");
        $this->assertEqualsCanonicalizing(['pagi', 'siang'], $bookedSlots);
    }

    public function test_booking_rejects_invalid_city_and_past_date(): void
    {
        $response = $this->postJson('/api/v1/bookings', [
            'full_name' => 'Alya',
            'email' => 'alya@example.com',
            'whatsapp' => '08123456789',
            'city' => 'Mars',
            'campus' => 'UGM',
            'session_type' => 'Personal Packages',
            'preferred_date' => now()->subDay()->toDateString(),
            'time_slot' => 'malam',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['city', 'preferred_date', 'time_slot']);
    }
}
