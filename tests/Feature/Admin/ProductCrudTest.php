<?php

namespace Tests\Feature\Admin;

use App\Http\Controllers\Admin\ProductController;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

class ProductCrudTest extends TestCase
{
    use DatabaseTransactions;

    public function test_create_and_update_tolerate_empty_optional_image_uploads(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();

        $this->post(route('admin.products.store'), [
            'category_id' => $category->id,
            'name' => 'Produk Tanpa Upload',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => $this->emptyUpload(),
            'gallery_images' => [$this->emptyUpload()],
        ])->assertSessionHasNoErrors()->assertRedirect(route('admin.products.index'));

        $product = Product::query()->where('name', 'Produk Tanpa Upload')->firstOrFail();
        $this->assertNull($product->main_image_path);
        $this->assertSame(0, $product->images()->count());

        Storage::disk('public')->put('products/keep-existing.jpg', 'existing image');
        $product->update(['main_image_path' => 'products/keep-existing.jpg']);

        $this->post(route('admin.products.update', $product), [
            '_method' => 'put',
            'category_id' => $category->id,
            'name' => 'Produk Diperbarui Tanpa Upload',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => $this->emptyUpload(),
            'gallery_images' => [$this->emptyUpload()],
        ])->assertRedirect(route('admin.products.index'));

        $product->refresh();
        $this->assertSame('Produk Diperbarui Tanpa Upload', $product->name);
        $this->assertSame('products/keep-existing.jpg', $product->main_image_path);
        Storage::disk('public')->assertExists($product->main_image_path);
        $this->assertSame(0, $product->images()->count());
    }

    public function test_main_and_gallery_images_upload_on_create_and_update(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();

        $this->post(route('admin.products.store'), [
            'category_id' => $category->id,
            'name' => 'Produk Bergambar',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->image('utama.jpg'),
            'gallery_images' => [UploadedFile::fake()->image('galeri.jpg')],
        ])->assertSessionHasNoErrors()->assertRedirect(route('admin.products.index'));

        $product = Product::query()->where('name', 'Produk Bergambar')->firstOrFail();
        $originalImage = $product->main_image_path;
        $originalGalleryImage = $product->images()->firstOrFail();
        Storage::disk('public')->assertExists($originalImage);
        Storage::disk('public')->assertExists($originalGalleryImage->image_path);

        $this->post(route('admin.products.update', $product), [
            '_method' => 'put',
            'category_id' => $category->id,
            'name' => 'Produk Bergambar Diperbarui',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->image('utama-baru.jpg'),
            'gallery_images' => [UploadedFile::fake()->image('galeri-baru.jpg')],
        ])->assertSessionHasNoErrors()->assertRedirect(route('admin.products.index'));

        $product->refresh();
        $newGalleryImage = $product->images()->where('id', '!=', $originalGalleryImage->id)->firstOrFail();
        $this->assertNotSame($originalImage, $product->main_image_path);
        Storage::disk('public')->assertMissing($originalImage);
        Storage::disk('public')->assertExists($product->main_image_path);
        Storage::disk('public')->assertExists($originalGalleryImage->image_path);
        Storage::disk('public')->assertExists($newGalleryImage->image_path);
    }

    public function test_invalid_replacement_upload_keeps_existing_product_image(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();
        Storage::disk('public')->put('products/keep-existing.jpg', 'existing image');
        $product = Product::factory()->create([
            'category_id' => $category->id,
            'main_image_path' => 'products/keep-existing.jpg',
        ]);

        $this->post(route('admin.products.update', $product), [
            '_method' => 'put',
            'category_id' => $category->id,
            'name' => $product->name,
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->create('invalid.txt', 10, 'text/plain'),
        ])->assertSessionHasErrors('image');

        $product->refresh();
        $this->assertSame('products/keep-existing.jpg', $product->main_image_path);
        Storage::disk('public')->assertExists($product->main_image_path);
    }

    public function test_storage_write_failure_returns_an_image_validation_error(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $category = Category::factory()->create();
        $disk = Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('putFileAs')->once()->andReturn(false);
        Storage::shouldReceive('disk')->with('public')->andReturn($disk);

        $this->post(route('admin.products.store'), [
            'category_id' => $category->id,
            'name' => 'Produk Gagal Upload',
            'is_active' => true,
            'is_featured' => false,
            'specifications_present' => true,
            'image' => UploadedFile::fake()->image('produk.jpg'),
        ])->assertSessionHasErrors('image');

        $this->assertDatabaseMissing('products', ['name' => 'Produk Gagal Upload']);
    }

    public function test_image_upload_uses_temporary_path_when_real_path_is_unavailable(): void
    {
        $temporaryFile = UploadedFile::fake()->image('produk.jpg');
        $file = new class($temporaryFile->getPathname()) extends UploadedFile
        {
            public function __construct(string $path)
            {
                parent::__construct($path, 'produk.jpg', 'image/jpeg', UPLOAD_ERR_OK, true);
            }

            public function getRealPath(): string|false
            {
                return false;
            }
        };

        $disk = Mockery::mock(FilesystemAdapter::class);
        $disk->shouldReceive('putFileAs')
            ->once()
            ->with('products', $file->getPathname(), Mockery::type('string'))
            ->andReturn('products/produk.jpg');
        Storage::shouldReceive('disk')->with('public')->once()->andReturn($disk);

        $method = new \ReflectionMethod(ProductController::class, 'storeImage');

        $this->assertSame(
            'products/produk.jpg',
            $method->invoke(app(ProductController::class), $file, 'products', 'image'),
        );
    }

    private function emptyUpload(): UploadedFile
    {
        return new UploadedFile('', '', 'application/octet-stream', UPLOAD_ERR_NO_FILE, true);
    }
}
