<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_filters_products_and_hides_inactive_records(): void
    {
        $category = Category::factory()->create(['name' => 'Laptop']);
        Product::factory()->create([
            'category_id' => $category->id,
            'name' => 'Laptop Bisnis X',
            'brand' => 'Merek Contoh',
            'price' => 38_000_000,
            'ekatalog_url' => 'https://katalog.inaproc.id/raksa-jaya-perdana/loq-17iax10',
            'is_featured' => true,
        ]);
        Product::factory()->create([
            'category_id' => $category->id,
            'name' => 'Laptop Rumah',
            'brand' => 'Merek Lain',
            'is_featured' => false,
        ]);
        Product::factory()->inactive()->create([
            'category_id' => $category->id,
            'name' => 'Laptop Nonaktif',
            'brand' => 'Merek Contoh',
            'is_featured' => true,
        ]);
        $inactiveCategory = Category::factory()->inactive()->create();
        Product::factory()->create([
            'category_id' => $inactiveCategory->id,
            'name' => 'Laptop Kategori Nonaktif',
            'brand' => 'Merek Contoh',
            'is_featured' => true,
        ]);

        $this->get(route('catalog.index', [
            'q' => 'Bisnis',
            'category' => $category->slug,
            'brand' => 'Merek Contoh',
            'featured' => '1',
        ]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Public/Catalog')
                ->where('products.total', 1)
                ->has('products.data', 1)
                ->where('products.data.0.name', 'Laptop Bisnis X')
                ->where('products.data.0.price', 38_000_000)
                ->where('products.data.0.ekatalog_url', 'https://katalog.inaproc.id/raksa-jaya-perdana/loq-17iax10')
                ->where('filters.category', $category->slug)
                ->where('filters.brand', 'Merek Contoh')
                ->where('filters.featured', true));
    }

    public function test_catalog_paginates_products_and_preserves_filters_in_page_links(): void
    {
        $category = Category::factory()->create();
        Product::factory()->count(13)->create([
            'category_id' => $category->id,
            'brand' => 'Merek Contoh',
        ]);

        $this->get(route('catalog.index', ['brand' => 'Merek Contoh']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Public/Catalog')
                ->where('products.total', 13)
                ->where('products.per_page', 12)
                ->where('products.last_page', 2)
                ->has('products.data', 12)
                ->where('products.links', fn ($links) => collect($links)->contains(
                    fn ($link) => str_contains($link['url'] ?? '', 'Merek'),
                )));
    }
}
