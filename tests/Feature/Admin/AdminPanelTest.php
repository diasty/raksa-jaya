<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_routes_require_an_admin_account(): void
    {
        $this->get(route('admin.dashboard'))->assertRedirect(route('admin.login'));

        $this->actingAs(User::factory()->create())
            ->get(route('admin.dashboard'))
            ->assertForbidden();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Admin/Dashboard'));
    }

    public function test_dashboard_shows_all_requested_catalog_counts(): void
    {
        $category = Category::factory()->create();
        Category::factory()->create();
        Product::factory()->create([
            'category_id' => $category->id,
            'is_active' => true,
            'ekatalog_url' => null,
        ]);
        Product::factory()->inactive()->create([
            'category_id' => $category->id,
            'ekatalog_url' => 'https://example.com/catalog-item',
        ]);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.dashboard'))
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Dashboard')
                ->where('stats.categories', 2)
                ->where('stats.products', 2)
                ->where('stats.activeProducts', 1)
                ->where('stats.productsWithoutEkatalog', 1));
    }

    public function test_admin_product_list_supports_search_filters_and_pagination(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();
        for ($index = 1; $index <= 11; $index++) {
            Product::factory()->create([
                'category_id' => $category->id,
                'name' => "Searchable Device {$index}",
                'brand' => 'Search Brand',
            ]);
        }

        Product::factory()->create([
            'category_id' => $category->id,
            'name' => 'Different Product',
        ]);

        $this->get(route('admin.products.index', [
            'q' => 'Searchable',
            'category_id' => $category->id,
            'status' => 'active',
        ]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/Products/Index')
                ->where('products.total', 11)
                ->where('products.per_page', 10)
                ->has('products.data', 10)
                ->where('filters.q', 'Searchable')
                ->where('filters.status', 'active')
                ->where('products.links', fn ($links) => collect($links)->contains(
                    fn ($link) => str_contains($link['url'] ?? '', 'Searchable'),
                )));
    }

    public function test_admin_login_rejects_non_admin_users(): void
    {
        $user = User::factory()->create();

        $this->post(route('admin.login.store'), [
            'email' => $user->email,
            'password' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_admin_can_sign_in_from_the_admin_login_page(): void
    {
        $admin = User::factory()->admin()->create();

        $this->post(route('admin.login.store'), [
            'email' => $admin->email,
            'password' => 'password',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin);
    }

    public function test_admin_can_create_update_and_delete_categories_with_images(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());

        $this->post(route('admin.categories.store'), [
            'name' => 'Jaringan',
            'description' => 'Perangkat jaringan',
            'is_active' => true,
            'image' => UploadedFile::fake()->image('jaringan.jpg'),
        ])->assertRedirect(route('admin.categories.index'));

        $category = Category::query()->where('name', 'Jaringan')->firstOrFail();
        $originalImage = $category->image_path;
        Storage::disk('public')->assertExists($originalImage);

        $this->post(route('admin.categories.update', $category), [
            '_method' => 'put',
            'name' => 'Jaringan Komputer',
            'description' => 'Kategori diperbarui',
            'is_active' => true,
            'image' => UploadedFile::fake()->image('jaringan-baru.jpg'),
        ])->assertRedirect(route('admin.categories.index'));

        $category->refresh();
        $this->assertSame('Jaringan Komputer', $category->name);
        Storage::disk('public')->assertMissing($originalImage);
        Storage::disk('public')->assertExists($category->image_path);

        Product::factory()->create(['category_id' => $category->id]);
        $this->delete(route('admin.categories.destroy', $category))
            ->assertSessionHasErrors('category');

        Product::query()->where('category_id', $category->id)->delete();
        $this->delete(route('admin.categories.destroy', $category))
            ->assertRedirect(route('admin.categories.index'));
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    public function test_admin_can_manage_products_and_product_images(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();

        $this->post(route('admin.products.store'), [
            'category_id' => $category->id,
            'name' => 'Laptop Admin',
            'brand' => 'Contoh',
            'model' => 'A1',
            'description' => 'Produk untuk pengujian',
            'ekatalog_url' => null,
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->image('laptop.jpg'),
        ])->assertRedirect(route('admin.products.index'));

        $product = Product::query()->where('name', 'Laptop Admin')->firstOrFail();
        $this->assertSame($category->id, $product->category_id);
        $originalImage = $product->main_image_path;
        Storage::disk('public')->assertExists($originalImage);

        $this->post(route('admin.products.update', $product), [
            '_method' => 'put',
            'category_id' => $category->id,
            'name' => 'Laptop Admin Terbaru',
            'brand' => 'Contoh',
            'model' => 'A2',
            'description' => 'Produk diperbarui',
            'ekatalog_url' => null,
            'is_active' => true,
            'is_featured' => true,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->image('laptop-baru.jpg'),
        ])->assertRedirect(route('admin.products.index'));

        $product->refresh();
        $this->assertSame('Laptop Admin Terbaru', $product->name);
        $this->assertTrue($product->is_featured);
        Storage::disk('public')->assertMissing($originalImage);
        Storage::disk('public')->assertExists($product->main_image_path);

        $this->delete(route('admin.products.destroy', $product))
            ->assertRedirect(route('admin.products.index'));
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        Storage::disk('public')->assertMissing($product->main_image_path);
    }

    public function test_admin_can_manage_product_specifications_and_gallery_images(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();

        $this->post(route('admin.products.store'), [
            'category_id' => $category->id,
            'name' => 'Produk Galeri',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'specifications' => [
                ['label' => 'Memori', 'value' => '16 GB'],
            ],
            'gallery_images' => [
                UploadedFile::fake()->image('produk-samping.jpg'),
                UploadedFile::fake()->image('produk-belakang.jpg'),
            ],
        ])->assertRedirect(route('admin.products.index'));

        $product = Product::query()->where('name', 'Produk Galeri')->firstOrFail();
        $this->assertSame([['label' => 'Memori', 'value' => '16 GB']], $product->specifications);
        $galleryImage = $product->images()->firstOrFail();
        Storage::disk('public')->assertExists($galleryImage->image_path);

        $this->get(route('catalog.show', $product->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Public/ProductDetail')
                ->where('product.specifications.0.label', 'Memori')
                ->has('product.gallery', 2));

        $this->post(route('admin.products.update', $product), [
            '_method' => 'put',
            'category_id' => $category->id,
            'name' => $product->name,
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'specifications' => [
                ['label' => 'Memori', 'value' => '32 GB'],
            ],
            'remove_gallery_images' => [$galleryImage->id],
        ])->assertRedirect(route('admin.products.index'));

        $product->refresh();
        $this->assertSame('32 GB', $product->specifications[0]['value']);
        $this->assertDatabaseMissing('product_images', ['id' => $galleryImage->id]);
        Storage::disk('public')->assertMissing($galleryImage->image_path);
    }
}
