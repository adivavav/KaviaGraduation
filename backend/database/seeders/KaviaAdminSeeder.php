<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class KaviaAdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) env('KAVIA_ADMIN_EMAIL', 'admin@kaviagraduation.id')));
        $password = (string) env('KAVIA_ADMIN_PASSWORD', 'KaviaAdmin#2026');

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Admin Kavia Grads.',
                'password' => Hash::make($password),
            ]
        );
    }
}
