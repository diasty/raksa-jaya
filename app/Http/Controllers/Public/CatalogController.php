<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'featured' => ['nullable', 'boolean'],
        ]);

        $search = trim($filters['q'] ?? '');
        $categorySlug = $filters['category'] ?? '';
        $brand = $filters['brand'] ?? '';

        $products = Product::query()
            ->active()
            ->whereHas('category', fn (Builder $query) => $query->active())
            ->with('category:id,name,slug')
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%")
                        ->orWhere('model', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($categorySlug !== '', fn (Builder $query) => $query->whereHas(
                'category',
                fn (Builder $categoryQuery) => $categoryQuery->where('slug', $categorySlug),
            ))
            ->when($brand !== '', fn (Builder $query) => $query->where('brand', $brand))
            ->when(array_key_exists('featured', $filters), fn (Builder $query) => $query->where(
                'is_featured',
                $request->boolean('featured'),
            ))
            ->orderByDesc('is_featured')
            ->latest()
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'brand' => $product->brand,
                'model' => $product->model,
                'price' => $product->price,
                'description' => $product->description,
                'image_url' => $product->main_image_path
                    ? Storage::disk('public')->url($product->main_image_path)
                    : null,
                'ekatalog_url' => $product->ekatalog_url,
                'is_featured' => $product->is_featured,
                'category' => [
                    'name' => $product->category->name,
                    'slug' => $product->category->slug,
                ],
            ]);

        return Inertia::render('Public/Catalog', [
            'products' => $products,
            'categories' => Category::query()
                ->active()
                ->withCount(['products as products_count' => fn (Builder $query) => $query->active()])
                ->orderBy('name')
                ->get(['id', 'name', 'slug'])
                ->map(fn (Category $category) => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'products_count' => $category->products_count,
                ]),
            'brands' => Product::query()
                ->active()
                ->whereNotNull('brand')
                ->where('brand', '!=', '')
                ->whereHas('category', fn (Builder $query) => $query->active())
                ->distinct()
                ->orderBy('brand')
                ->pluck('brand')
                ->values(),
            'filters' => [
                'q' => $search,
                'category' => $categorySlug,
                'brand' => $brand,
                'featured' => array_key_exists('featured', $filters) && $request->boolean('featured'),
            ],
        ]);
    }
}
