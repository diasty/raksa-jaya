<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CatalogProductController extends Controller
{
    public function show(string $slug): Response
    {
        $product = Product::query()
            ->active()
            ->where('slug', $slug)
            ->whereHas('category', fn ($query) => $query->active())
            ->with(['category:id,name,slug', 'images'])
            ->firstOrFail();

        $gallery = collect([$product->main_image_path])
            ->merge($product->images->pluck('image_path'))
            ->filter()
            ->unique()
            ->values()
            ->map(fn (string $path) => Storage::disk('public')->url($path));

        return Inertia::render('Public/ProductDetail', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'brand' => $product->brand,
                'model' => $product->model,
                'price' => $product->price,
                'description' => $product->description,
                'specifications' => $product->specifications ?? [],
                'ekatalog_url' => $product->ekatalog_url,
                'is_featured' => $product->is_featured,
                'category' => [
                    'name' => $product->category->name,
                    'slug' => $product->category->slug,
                ],
                'gallery' => $gallery,
            ],
        ]);
    }
}
