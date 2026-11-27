<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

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
        $data['main_image_path'] = $request->file('image')?->store('products', 'public');
        $galleryImages = $request->file('gallery_images', []);
        unset($data['gallery_images'], $data['remove_gallery_images'], $data['specifications_present']);

        $product = Product::create($data);
        $this->storeGalleryImages($product, $galleryImages);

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
        $galleryImages = $request->file('gallery_images', []);
        $removeGalleryImageIds = $data['remove_gallery_images'] ?? [];

        unset($data['gallery_images'], $data['remove_gallery_images'], $data['specifications_present']);

        if ($request->hasFile('image')) {
            $data['main_image_path'] = $request->file('image')->store('products', 'public');
        }

        $product->update($data);

        if (isset($data['main_image_path']) && $oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        if ($removeGalleryImageIds) {
            $imagesToRemove = $product->images()->whereIn('id', $removeGalleryImageIds)->get();
            foreach ($imagesToRemove as $image) {
                Storage::disk('public')->delete($image->image_path);
                $image->delete();
            }
        }

        $this->storeGalleryImages($product, $galleryImages);

        return redirect()->route('admin.products.index')->with('success', 'Produk berhasil diperbarui.');
    }

    public function destroy(Product $product): RedirectResponse
    {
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

    /**
     * @param  array<int, \Illuminate\Http\UploadedFile>  $images
     */
    private function storeGalleryImages(Product $product, array $images): void
    {
        $sortOrder = (int) $product->images()->max('sort_order') + 1;

        foreach ($images as $image) {
            $product->images()->create([
                'image_path' => $image->store('products/gallery', 'public'),
                'sort_order' => $sortOrder++,
            ]);
        }
    }
}
