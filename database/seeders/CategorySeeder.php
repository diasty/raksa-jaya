<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Enam kategori awal CV. Raksa Jaya Perdana.
     */
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Laptop & Notebook',
                'slug' => 'laptop-notebook',
                'description' => 'Laptop dan notebook untuk kebutuhan kerja, belajar, dan penggunaan sehari-hari.',
            ],
            [
                'name' => 'Komputer Desktop',
                'slug' => 'komputer-desktop',
                'description' => 'Komputer desktop untuk keperluan kantor dan penggunaan di tempat kerja.',
            ],
            [
                'name' => 'Printer & Scanner',
                'slug' => 'printer-scanner',
                'description' => 'Printer dan scanner untuk pencetakan serta pemindaian dokumen.',
            ],
            [
                'name' => 'Perangkat Jaringan',
                'slug' => 'perangkat-jaringan',
                'description' => 'Perangkat jaringan untuk menghubungkan komputer dan peralatan kantor.',
            ],
            [
                'name' => 'Aksesori Komputer',
                'slug' => 'aksesori-komputer',
                'description' => 'Perlengkapan pelengkap komputer, seperti mouse, keyboard, dan kabel.',
            ],
            [
                'name' => 'Monitor & Display',
                'slug' => 'monitor-display',
                'description' => 'Monitor dan layar untuk menampilkan pekerjaan di komputer.',
            ],
        ];

        foreach ($categories as $category) {
            Category::query()->updateOrCreate(
                ['slug' => $category['slug']],
                [
                    'name' => $category['name'],
                    'description' => $category['description'],
                    'image_path' => null,
                    'is_active' => true,
                ]
            );
        }
    }
}
