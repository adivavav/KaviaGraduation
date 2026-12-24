<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Package;
use App\Models\PortfolioItem;
use Illuminate\Database\Seeder;

class KaviaCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $portfolioItems = [
            [
                'slug' => 'uii-galarasa-heritage',
                'title' => 'GalaRasa Heritage Session',
                'category' => 'heritage',
                'campus' => 'Universitas Islam Indonesia (UII)',
                'venue' => 'GalaRasa, Yogyakarta',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/tt-uii-galarasa.jpg',
                'alt_text' => 'Potret wisuda di GalaRasa Yogyakarta oleh Kavia Graduation',
                'caption' => 'Potret wisuda bernuansa hangat di interior heritage GalaRasa, Yogyakarta.',
                'featured' => true,
                'sort_order' => 1,
            ],
            [
                'slug' => 'sekar-kedhaton-editorial',
                'title' => 'Sekar Kedhaton Editorial',
                'category' => 'indoor',
                'campus' => 'Yogyakarta Graduation',
                'venue' => 'Sekar Kedhaton, Kotagede',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/tt-sekar-kedhaton.jpg',
                'alt_text' => 'Sesi foto wisuda editorial di Sekar Kedhaton Yogyakarta oleh Kavia Graduation',
                'caption' => 'Komposisi editorial pencahayaan hangat dengan latar arsitektur klasik Kotagede.',
                'featured' => true,
                'sort_order' => 2,
            ],
            [
                'slug' => 'uny-campus-portrait',
                'title' => 'UNY Campus Landmark',
                'category' => 'campus',
                'campus' => 'Universitas Negeri Yogyakarta (UNY)',
                'venue' => 'Kampus UNY, Sleman',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/tt-uny-campus.jpg',
                'alt_text' => 'Foto wisuda outdoor di kampus UNY Yogyakarta oleh Kavia Graduation',
                'caption' => 'Sesi foto wisuda outdoor di area ikonik kampus Universitas Negeri Yogyakarta.',
                'featured' => true,
                'sort_order' => 3,
            ],
            [
                'slug' => 'rumah-pesik-solo-session',
                'title' => 'Rumah Pesik Solo Portrait',
                'category' => 'solo',
                'campus' => 'STIE SBI & Kampus Jogja',
                'venue' => 'Rumah Pesik, Yogyakarta',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/ig-feed-1.jpg',
                'alt_text' => 'Potret wisuda solo di Rumah Pesik oleh Kavia Graduation',
                'caption' => 'Potret wisuda personal di arsitektur klasik Rumah Pesik Yogyakarta dengan tone hangat.',
                'featured' => true,
                'sort_order' => 4,
            ],
            [
                'slug' => 'gik-ugm-couple-session',
                'title' => 'GIK UGM Couple Session',
                'category' => 'couple',
                'campus' => 'Universitas Gadjah Mada (UGM)',
                'venue' => 'Gelanggang Inovasi & Kreativitas UGM',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/tt-couple-ugm.jpg',
                'alt_text' => 'Foto wisuda berdua pasangan di GIK UGM Yogyakarta oleh Kavia Graduation',
                'caption' => 'Merayakan hari kelulusan berdua bersama orang terkasih di koridor editorial GIK UGM.',
                'featured' => true,
                'sort_order' => 5,
            ],
            [
                'slug' => 'uin-suka-group-session',
                'title' => 'UIN Sunan Kalijaga Group Session',
                'category' => 'group',
                'campus' => 'UIN Sunan Kalijaga Yogyakarta',
                'venue' => 'Kampus UIN Sunan Kalijaga, Yogyakarta',
                'city' => 'Yogyakarta',
                'image_path' => '/images/kavia/tt-group-uinsuka.jpg',
                'alt_text' => 'Foto wisuda grup satu angkatan di UIN Sunan Kalijaga oleh Kavia Graduation',
                'caption' => 'Kebersamaan hangat satu angkatan merayakan kelulusan bersama sahabat di kampus UIN Sunan Kalijaga.',
                'featured' => true,
                'sort_order' => 6,
            ],
        ];

        PortfolioItem::query()
            ->whereNotIn('slug', array_column($portfolioItems, 'slug'))
            ->delete();

        foreach ($portfolioItems as $item) {
            PortfolioItem::updateOrCreate(['slug' => $item['slug']], $item);
        }

        $packages = [
            [
                'slug' => 'pre-post-graduation',
                'name' => 'Pre/Post Graduation',
                'tier_code' => '1 WISUDAWAN & FAMILY',
                'summary' => 'Sesi foto sebelum atau sesudah hari wisuda untuk 1 wisudawan bersama keluarga dengan suasana lebih santai.',
                'duration_label' => '60 Menit',
                'deliverables' => [
                    '1 Wisudawan & Family',
                    'Unlimited Shoot (60 Menit)',
                    '1 Lokasi Sesi',
                    'All File On Drive + 20 File Edit',
                ],
                'price_label' => 'Start from Rp 250.000',
                'base_price' => 250000,
                'city_coverage' => 'Yogyakarta, Solo, Semarang',
                'is_highlighted' => false,
                'sort_order' => 1,
            ],
            [
                'slug' => 'personal-packages',
                'name' => 'Personal Packages',
                'tier_code' => '1 WISUDAWAN',
                'summary' => 'Fokus penuh pada potret wisuda personal di area kampus atau venue heritage pilihan Anda.',
                'duration_label' => '60 Menit',
                'deliverables' => [
                    '1 Wisudawan',
                    'Unlimited Shoot (60 Menit)',
                    '1 Lokasi Sesi',
                    'All File On Drive + 20 File Edit',
                ],
                'price_label' => 'Start from Rp 275.000',
                'base_price' => 275000,
                'city_coverage' => 'Yogyakarta, Solo, Semarang',
                'is_highlighted' => false,
                'sort_order' => 2,
            ],
            [
                'slug' => 'family-packages',
                'name' => 'Family Packages',
                'tier_code' => '1 WISUDAWAN & FAMILY',
                'summary' => 'Abadikan kebahagiaan hari kelulusan untuk 1 wisudawan bersama orang tua dan keluarga tercinta.',
                'duration_label' => '60 Menit',
                'deliverables' => [
                    '1 Wisudawan & Family',
                    'Unlimited Shoot (60 Menit)',
                    '1 Lokasi Sesi',
                    'All File On Drive + 20 File Edit',
                ],
                'price_label' => 'Start from Rp 300.000',
                'base_price' => 300000,
                'city_coverage' => 'Yogyakarta, Solo, Semarang',
                'is_highlighted' => false,
                'sort_order' => 3,
            ],
            [
                'slug' => 'couple-packages',
                'name' => 'Couple Packages',
                'tier_code' => '2 WISUDAWAN',
                'summary' => 'Sesi potret wisuda hangat untuk 2 wisudawan bersama pasangan atau sahabat terdekat dalam satu sesi.',
                'duration_label' => '60 Menit',
                'deliverables' => [
                    '2 Wisudawan',
                    'Unlimited Shoot (60 Menit)',
                    '1 Lokasi Sesi',
                    'All File On Drive + 25 File Edit',
                ],
                'price_label' => 'Start from Rp 375.000',
                'base_price' => 375000,
                'city_coverage' => 'Yogyakarta, Solo, Semarang',
                'is_highlighted' => false,
                'sort_order' => 4,
            ],
            [
                'slug' => 'group-session',
                'name' => 'Group Session',
                'tier_code' => '5 WISUDAWAN',
                'summary' => 'Dokumentasi kelulusan seru dan elegan untuk 5 wisudawan bersama geng atau rekan satu angkatan.',
                'duration_label' => '60 Menit',
                'deliverables' => [
                    '5 Wisudawan',
                    'Unlimited Shoot (60 Menit)',
                    '1 Lokasi Sesi',
                    'All File On Drive + 30 File Edit',
                ],
                'price_label' => 'Start from Rp 550.000',
                'base_price' => 550000,
                'city_coverage' => 'Yogyakarta, Solo, Semarang',
                'is_highlighted' => false,
                'sort_order' => 5,
            ],
        ];

        Package::query()
            ->whereNotIn('slug', array_column($packages, 'slug'))
            ->delete();

        foreach ($packages as $pkg) {
            Package::updateOrCreate(['slug' => $pkg['slug']], $pkg);
        }

        // Backfill package_price on existing bookings that still have 0
        $priceMap = Package::query()->pluck('base_price', 'slug');
        $namePriceMap = Package::query()->pluck('base_price', 'name');
        Booking::query()
            ->where('package_price', 0)
            ->each(function (Booking $b) use ($priceMap, $namePriceMap): void {
                $price = ($b->package_slug && isset($priceMap[$b->package_slug]))
                    ? (int) $priceMap[$b->package_slug]
                    : (int) ($namePriceMap[$b->session_type] ?? 275000);
                $b->forceFill(['package_price' => $price])->save();
            });
    }
}
