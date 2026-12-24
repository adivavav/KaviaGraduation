<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Package;
use App\Models\PortfolioItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    private const ALLOWED_CATEGORIES = [
        'all',
        'solo',
        'heritage',
        'campus',
        'indoor',
        'couple',
        'group',
    ];

    public function index(Request $request): JsonResponse
    {
        $category = strtolower((string) $request->query('category', 'all'));
        if (! in_array($category, self::ALLOWED_CATEGORIES, true)) {
            $category = 'all';
        }

        $portfolioQuery = PortfolioItem::query()->orderBy('sort_order');
        if ($category !== 'all') {
            $portfolioQuery->where('category', $category);
        }

        $portfolio = $portfolioQuery->get([
            'id',
            'slug',
            'title',
            'category',
            'campus',
            'venue',
            'city',
            'image_path',
            'alt_text',
            'caption',
            'featured',
        ]);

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
                'city_coverage',
                'is_highlighted',
            ]);

        return response()->json([
            'brand' => [
                'name' => 'Kavia Graduation',
                'wordmark' => 'Kavia Grads.',
                'tagline' => 'Where Moments Become Memories',
                'pillars' => ['Timeless', 'Elegant', 'Meaningful'],
                'cities' => ['Yogyakarta (YK)', 'Solo (SOC)', 'Semarang (SMG)'],
                'instagram' => 'https://www.instagram.com/kaviagraduation/',
                'instagram_handle' => '@kaviagraduation',
                'tiktok' => 'https://www.tiktok.com/@kavia.graduation',
                'tiktok_handle' => '@kavia.graduation',
            ],
            'portfolio' => $portfolio,
            'packages' => $packages,
            'addons' => [
                [
                    'id' => 'extra-person',
                    'name' => 'Tambah Orang (+ Orang)',
                    'price_label' => 'Rp 50.000',
                    'note' => 'Tambahan peserta di luar kuota paket',
                ],
                [
                    'id' => 'extra-time',
                    'name' => 'Extra Time (30 Menit)',
                    'price_label' => 'Rp 150.000',
                    'note' => 'Perpanjangan durasi sesi foto',
                ],
                [
                    'id' => 'extra-edit',
                    'name' => '+ Edit Per File',
                    'price_label' => 'Rp 20.000',
                    'note' => 'Tambahan file foto edit tone Kavia',
                ],
            ],
            'booking_process' => [
                [
                    'step' => '01',
                    'title' => 'Package Details',
                    'detail' => 'Konsultasi dan booking tanggal sesi. DP minimal 50% untuk konfirmasi jadwal.',
                ],
                [
                    'step' => '02',
                    'title' => 'Planning',
                    'detail' => 'Diskusi konsep, lokasi, serta detail peserta minimal H-7 sebelum sesi.',
                ],
                [
                    'step' => '03',
                    'title' => 'The Session',
                    'detail' => 'Pelaksanaan sesi foto wisuda 60 menit unlimited shoot sesuai jadwal.',
                ],
                [
                    'step' => '04',
                    'title' => 'Editing',
                    'detail' => 'Seleksi dan editing foto dengan detail serta kualitas warna khas Kavia Grads.',
                ],
                [
                    'step' => '05',
                    'title' => 'Delivery',
                    'detail' => 'Hasil foto dikirim via Google Drive dalam 3 sampai 14 hari kerja (simpan maks. 30 hari).',
                ],
            ],
            'terms_summary' => [
                'Booking sah setelah pembayaran DP minimal 50%; pelunasan maksimal pada hari sesi atau sebelum file dikirim.',
                'Reschedule maksimal H-3 dan berlaku 1 kali perubahan jadwal; pembatalan oleh klien membuat DP hangus.',
                'Semua file asli dan hasil edit dikirim melalui Google Drive dalam 3 sampai 14 hari kerja.',
            ],
        ]);
    }
}
