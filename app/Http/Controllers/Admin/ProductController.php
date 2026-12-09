<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\DetailPembelian;
use App\Models\DetailPenjualan;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use League\Flysystem\FilesystemException;
use Symfony\Component\HttpFoundation\File\UploadedFile as SymfonyUploadedFile;
use Throwable;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'status' => ['nullable', 'in:active,inactive'],
        ]);
        $search = trim($filters['q'] ?? '');

        return Inertia::render('Admin/Products/Index', [
            'products' => Product::query()
                ->with('category:id,name')
                ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%")
                        ->orWhere('model', 'like', "%{$search}%")
                        ->orWhereHas('category', fn ($categoryQuery) => $categoryQuery->where('name', 'like', "%{$search}%"));
                }))
                ->when(isset($filters['category_id']), fn ($query) => $query->where('category_id', $filters['category_id']))
                ->when(isset($filters['status']), fn ($query) => $query->where('is_active', $filters['status'] === 'active'))
                ->latest()
                ->paginate(10)
                ->withQueryString()
                ->through(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => $product->name,
                    'category' => $product->category->name,
                    'brand' => $product->brand,
                    'model' => $product->model,
                    'image_url' => $product->main_image_path
                        ? Storage::disk('public')->url($product->main_image_path)
                        : null,
                    'is_active' => $product->is_active,
                    'is_featured' => $product->is_featured,
                ]),
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'q' => $search,
                'category_id' => $filters['category_id'] ?? '',
                'status' => $filters['status'] ?? '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Products/Form', [
            'product' => null,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatedData($request);
        $image = $this->optionalImage($request, 'image');
        $galleryImages = $this->galleryImages($request);
        unset($data['gallery_images'], $data['remove_gallery_images'], $data['specifications_present']);

        $storedPaths = [];

        try {
            if ($image) {
                $data['main_image_path'] = $this->storeImage($image, 'products', 'image');
                $storedPaths[] = $data['main_image_path'];
            }

            $galleryPaths = [];
            foreach ($galleryImages as $index => $galleryImage) {
                $path = $this->storeImage(
                    $galleryImage,
                    'products/gallery',
                    "gallery_images.{$index}",
                );
                $galleryPaths[] = $path;
                $storedPaths[] = $path;
            }

            DB::transaction(function () use ($data, $galleryPaths): void {
                $product = new Product($data);
                if (! $product->save()) {
                    throw new \RuntimeException('Produk gagal disimpan.');
                }

                $this->storeGalleryImages($product, $galleryPaths);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('public')->delete($storedPaths);
            }

            throw $exception;
        }

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil ditambahkan.');
    }

    public function edit(Product $product): Response
    {
        return Inertia::render('Admin/Products/Form', [
            'product' => [
                'id' => $product->id,
                'category_id' => $product->category_id,
                'name' => $product->name,
                'brand' => $product->brand,
                'model' => $product->model,
                'price' => $product->price,
                'description' => $product->description,
                'ekatalog_url' => $product->ekatalog_url,
                'is_featured' => $product->is_featured,
                'is_active' => $product->is_active,
                'image_url' => $product->main_image_path
                    ? Storage::disk('public')->url($product->main_image_path)
                    : null,
                'specifications' => $product->specifications ?? [],
                'gallery' => $product->images->map(fn ($image) => [
                    'id' => $image->id,
                    'image_url' => Storage::disk('public')->url($image->image_path),
                ]),
            ],
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $data = $this->validatedData($request);
        $oldImage = $product->main_image_path;
        $image = $this->optionalImage($request, 'image');
        $galleryImages = $this->galleryImages($request);
        $removeGalleryImageIds = $data['remove_gallery_images'] ?? [];
        $imagesToRemove = $product->images()->whereIn('id', $removeGalleryImageIds)->get();

        unset($data['gallery_images'], $data['remove_gallery_images'], $data['specifications_present']);

        $storedPaths = [];
        $newImagePath = null;
        $galleryPaths = [];

        try {
            if ($image) {
                $newImagePath = $this->storeImage($image, 'products', 'image');
                $storedPaths[] = $newImagePath;
            }

            foreach ($galleryImages as $index => $galleryImage) {
                $path = $this->storeImage(
                    $galleryImage,
                    'products/gallery',
                    "gallery_images.{$index}",
                );
                $galleryPaths[] = $path;
                $storedPaths[] = $path;
            }

            DB::transaction(function () use (
                $data,
                $galleryPaths,
                $imagesToRemove,
                $newImagePath,
                $product,
            ): void {
                if ($newImagePath !== null) {
                    $data['main_image_path'] = $newImagePath;
                }

                $product->fill($data);
                if (! $product->save()) {
                    throw new \RuntimeException('Produk gagal diperbarui.');
                }

                foreach ($imagesToRemove as $imageToRemove) {
                    if (! $imageToRemove->delete()) {
                        throw new \RuntimeException('Gambar galeri gagal dihapus.');
                    }
                }

                $this->storeGalleryImages($product, $galleryPaths);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('public')->delete($storedPaths);
            }

            throw $exception;
        }

        if ($newImagePath !== null && $oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        if ($imagesToRemove->isNotEmpty()) {
            Storage::disk('public')->delete($imagesToRemove->pluck('image_path')->all());
        }

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil diperbarui.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $sudahDigunakanDalamPembelian = DetailPembelian::query()
            ->where('produk_id', $product->id)
            ->exists();
        $sudahDigunakanDalamPenjualan = DetailPenjualan::query()
            ->where('produk_id', $product->id)
            ->exists();

        if ($sudahDigunakanDalamPembelian || $sudahDigunakanDalamPenjualan) {
            return redirect()
                ->route('admin.products.index')
                ->with('error', 'Produk tidak dapat dihapus karena sudah digunakan dalam transaksi pembelian atau penjualan. Nonaktifkan produk jika tidak lagi dijual.');
        }

        $imagePaths = $product->images()->pluck('image_path')->all();
        if ($product->main_image_path) {
            $imagePaths[] = $product->main_image_path;
        }

        $product->delete();
        Storage::disk('public')->delete($imagePaths);

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil dihapus.');
    }

    /**
     * @return array{
     *     category_id: int,
     *     name: string,
     *     brand: ?string,
     *     model: ?string,
     *     price: ?int,
     *     description: ?string,
     *     specifications: array<int, array{label: string, value: string}>,
     *     ekatalog_url: ?string,
     *     is_featured: bool,
     *     is_active: bool
     * }
     */
    private function validatedData(Request $request): array
    {
        $this->removeEmptyUploadParts($request);

        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'model' => ['nullable', 'string', 'max:255'],
            'price' => ['nullable', 'integer', 'min:0'],
            'description' => ['nullable', 'string'],
            'specifications_present' => ['required', 'accepted'],
            'specifications' => ['nullable', 'array', 'max:50'],
            'specifications.*.label' => ['required', 'string', 'max:255'],
            'specifications.*.value' => ['required', 'string', 'max:1000'],
            'ekatalog_url' => ['nullable', 'url', 'max:2048'],
            'is_featured' => ['required', 'boolean'],
            'is_active' => ['required', 'boolean'],
            'image' => ['nullable', 'image', 'max:5120'],
            'gallery_images' => ['nullable', 'array', 'max:20'],
            'gallery_images.*' => ['image', 'max:5120'],
            'remove_gallery_images' => ['nullable', 'array'],
            'remove_gallery_images.*' => ['integer', 'distinct', 'exists:product_images,id'],
        ]);

        $data['specifications'] = $request->input('specifications', []);
        unset($data['image'], $data['specifications_present']);

        return $data;
    }

    private function removeEmptyUploadParts(Request $request): void
    {
        $image = $request->files->get('image');
        if ($image instanceof SymfonyUploadedFile && $this->isEmptyUpload($image)) {
            $request->files->remove('image');
        }

        $galleryImages = $request->files->get('gallery_images');
        if (! is_array($galleryImages)) {
            return;
        }

        $galleryImages = array_filter(
            $galleryImages,
            fn ($file) => ! ($file instanceof SymfonyUploadedFile && $this->isEmptyUpload($file)),
        );

        if ($galleryImages) {
            $request->files->set('gallery_images', $galleryImages);
        } else {
            $request->files->remove('gallery_images');
        }
    }

    /**
     * @param  array<int, string>  $imagePaths
     */
    private function storeGalleryImages(Product $product, array $imagePaths): void
    {
        $sortOrder = (int) $product->images()->max('sort_order') + 1;

        foreach ($imagePaths as $imagePath) {
            $galleryImage = $product->images()->create([
                'image_path' => $imagePath,
                'sort_order' => $sortOrder++,
            ]);

            if (! $galleryImage->exists) {
                throw new \RuntimeException('Gambar galeri gagal disimpan.');
            }
        }
    }

    private function optionalImage(Request $request, string $key): ?UploadedFile
    {
        $file = $request->file($key);
        if (! $file instanceof UploadedFile || $this->isEmptyUpload($file)) {
            return null;
        }

        $this->assertUsableUpload($file, $key);

        return $file;
    }

    /**
     * @return array<int, UploadedFile>
     */
    private function galleryImages(Request $request): array
    {
        $files = $request->file('gallery_images', []);
        if ($files instanceof UploadedFile) {
            $files = [$files];
        }

        $validFiles = [];
        foreach (is_array($files) ? $files : [] as $index => $file) {
            if (! $file instanceof UploadedFile || $this->isEmptyUpload($file)) {
                continue;
            }

            $this->assertUsableUpload($file, "gallery_images.{$index}");

            $validFiles[] = $file;
        }

        return $validFiles;
    }

    private function storeImage(UploadedFile $file, string $directory, string $errorKey): string
    {
        $this->assertUsableUpload($file, $errorKey);
        $sourcePath = $file->getRealPath();
        if (! is_string($sourcePath) || $sourcePath === '') {
            $sourcePath = $file->getPathname();
        }

        try {
            $path = Storage::disk('public')->putFileAs($directory, $sourcePath, $file->hashName());
        } catch (FilesystemException|\ErrorException|\InvalidArgumentException|\TypeError|\ValueError) {
            throw ValidationException::withMessages([
                $errorKey => 'Gambar gagal disimpan. Silakan coba unggah kembali.',
            ]);
        }

        if (! is_string($path) || $path === '') {
            throw ValidationException::withMessages([
                $errorKey => 'Gambar gagal disimpan. Silakan coba unggah kembali.',
            ]);
        }

        return $path;
    }

    private function assertUsableUpload(UploadedFile $file, string $errorKey): void
    {
        if (! $file->isValid() || $file->getPathname() === '') {
            throw ValidationException::withMessages([
                $errorKey => 'Gambar gagal diunggah. Silakan pilih ulang file atau kosongkan kolom gambar.',
            ]);
        }
    }

    private function isEmptyUpload(SymfonyUploadedFile $file): bool
    {
        return $file->getError() === UPLOAD_ERR_NO_FILE
            || ($file->getPathname() === '' && $file->getClientOriginalName() === '');
    }
}
