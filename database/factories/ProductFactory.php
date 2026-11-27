<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Contoh '.fake()->unique()->words(3, true);

        return [
            'category_id' => Category::factory(),
            'name' => $name,
            'slug' => Str::slug($name),
            'brand' => 'Merek Contoh',
            'model' => 'Tipe-'.fake()->numerify('###'),
            'price' => null,
            'description' => 'Data contoh untuk pengujian. Bukan stok resmi CV. Raksa Jaya Perdana.',
            'specifications' => [
                ['label' => 'Status data', 'value' => 'Contoh, bukan stok resmi'],
            ],
            'main_image_path' => null,
            'ekatalog_url' => null,
            'is_featured' => false,
            'is_active' => true,
        ];
    }

    public function featured(): static
    {
        return $this->state(fn () => [
            'is_featured' => true,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => [
            'is_active' => false,
        ]);
    }
}
