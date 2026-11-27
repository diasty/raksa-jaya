<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Produk fiktif untuk pengujian. Bukan stok resmi perusahaan.
     */
    public function run(): void
    {
        $note = 'Data contoh untuk pengujian. Bukan stok resmi CV. Raksa Jaya Perdana.';

        $products = [
            [
                'category' => 'laptop-notebook',
                'name' => 'Contoh Laptop Bisnis 14 Inci',
                'slug' => 'contoh-laptop-bisnis-14-inci',
                'brand' => 'Merek ContohBook',
                'model' => 'CB-14',
                'is_featured' => true,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Layar', 'value' => '14 inci (data contoh)'],
                    ['label' => 'Memori', 'value' => '8 GB (data contoh)'],
                    ['label' => 'Penyimpanan', 'value' => '256 GB (data contoh)'],
                ],
            ],
            [
                'category' => 'laptop-notebook',
                'name' => 'Contoh Laptop Pelajar 15 Inci',
                'slug' => 'contoh-laptop-pelajar-15-inci',
                'brand' => 'Merek ContohBook',
                'model' => 'CB-15',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Layar', 'value' => '15 inci (data contoh)'],
                    ['label' => 'Memori', 'value' => '8 GB (data contoh)'],
                ],
            ],
            [
                'category' => 'komputer-desktop',
                'name' => 'Contoh Komputer Desktop Kantor',
                'slug' => 'contoh-komputer-desktop-kantor',
                'brand' => 'Merek ContohPC',
                'model' => 'PC-K01',
                'is_featured' => true,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Prosesor', 'value' => 'Data contoh'],
                    ['label' => 'Memori', 'value' => '8 GB (data contoh)'],
                ],
            ],
            [
                'category' => 'komputer-desktop',
                'name' => 'Contoh Komputer Desktop Belajar',
                'slug' => 'contoh-komputer-desktop-belajar',
                'brand' => 'Merek ContohPC',
                'model' => 'PC-B02',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Penyimpanan', 'value' => '512 GB (data contoh)'],
                ],
            ],
            [
                'category' => 'printer-scanner',
                'name' => 'Contoh Printer Laser Mono',
                'slug' => 'contoh-printer-laser-mono',
                'brand' => 'Merek ContohPrint',
                'model' => 'PR-L01',
                'is_featured' => true,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Jenis cetak', 'value' => 'Laser mono (data contoh)'],
                ],
            ],
            [
                'category' => 'printer-scanner',
                'name' => 'Contoh Scanner Dokumen',
                'slug' => 'contoh-scanner-dokumen',
                'brand' => 'Merek ContohPrint',
                'model' => 'SC-D01',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Jenis', 'value' => 'Scanner dokumen (data contoh)'],
                ],
            ],
            [
                'category' => 'perangkat-jaringan',
                'name' => 'Contoh Router Wi-Fi',
                'slug' => 'contoh-router-wifi',
                'brand' => 'Merek ContohNet',
                'model' => 'RT-W01',
                'is_featured' => true,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Koneksi', 'value' => 'Wi-Fi (data contoh)'],
                ],
            ],
            [
                'category' => 'perangkat-jaringan',
                'name' => 'Contoh Switch 8 Port',
                'slug' => 'contoh-switch-8-port',
                'brand' => 'Merek ContohNet',
                'model' => 'SW-8',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Port', 'value' => '8 port (data contoh)'],
                ],
            ],
            [
                'category' => 'aksesori-komputer',
                'name' => 'Contoh Mouse Nirkabel',
                'slug' => 'contoh-mouse-nirkabel',
                'brand' => 'Merek ContohGear',
                'model' => 'MS-N01',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Koneksi', 'value' => 'Nirkabel (data contoh)'],
                ],
            ],
            [
                'category' => 'aksesori-komputer',
                'name' => 'Contoh Keyboard USB',
                'slug' => 'contoh-keyboard-usb',
                'brand' => 'Merek ContohGear',
                'model' => 'KB-U01',
                'is_featured' => false,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Koneksi', 'value' => 'USB (data contoh)'],
                ],
            ],
            [
                'category' => 'monitor-display',
                'name' => 'Contoh Monitor 24 Inci',
                'slug' => 'contoh-monitor-24-inci',
                'brand' => 'Merek ContohView',
                'model' => 'MN-24',
                'is_featured' => true,
                'is_active' => true,
                'specifications' => [
                    ['label' => 'Ukuran', 'value' => '24 inci (data contoh)'],
                ],
            ],
            [
                'category' => 'monitor-display',
                'name' => 'Contoh Produk Nonaktif',
                'slug' => 'contoh-produk-nonaktif',
                'brand' => 'Merek ContohView',
                'model' => 'MN-OFF',
                'is_featured' => false,
                'is_active' => false,
                'specifications' => [
                    ['label' => 'Status', 'value' => 'Nonaktif, hanya untuk pengujian filter'],
                ],
            ],
        ];

        foreach ($products as $product) {
            $category = Category::query()->where('slug', $product['category'])->firstOrFail();

            Product::query()->updateOrCreate(
                ['slug' => $product['slug']],
                [
                    'category_id' => $category->id,
                    'name' => $product['name'],
                    'brand' => $product['brand'],
                    'model' => $product['model'],
                    'description' => $note,
                    'specifications' => $product['specifications'],
                    'main_image_path' => null,
                    'ekatalog_url' => null,
                    'is_featured' => $product['is_featured'],
                    'is_active' => $product['is_active'],
                ]
            );
        }
    }
}
