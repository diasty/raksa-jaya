<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class ExampleCatalogProductSeeder extends Seeder
{
    public function run(): void
    {
        $category = Category::query()->updateOrCreate(
            ['slug' => 'laptop-notebook'],
            [
                'name' => 'Laptop & Notebook',
                'description' => 'Laptop dan notebook untuk kebutuhan kerja, belajar, dan penggunaan sehari-hari.',
                'is_active' => true,
            ],
        );

        Product::query()->updateOrCreate(
            ['slug' => 'lenovo-loq-17iax10'],
            [
                'category_id' => $category->id,
                'name' => 'Laptop Lenovo LOQ 17IAX10',
                'brand' => 'Lenovo',
                'model' => 'LOQ 17IAX10',
                'price' => 38_000_000,
                'description' => 'Contoh produk katalog. Hubungi kami untuk informasi ketersediaan dan detail produk.',
                'specifications' => [],
                'main_image_path' => null,
                'ekatalog_url' => 'https://katalog.inaproc.id/raksa-jaya-perdana/loq-17iax10',
                'is_featured' => true,
                'is_active' => true,
            ],
        );
    }
}
