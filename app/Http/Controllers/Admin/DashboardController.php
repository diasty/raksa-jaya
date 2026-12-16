<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'categories' => Category::count(),
                'products' => Product::count(),
                'activeProducts' => Product::active()->count(),
                'productsWithoutEkatalog' => Product::query()
                    ->where(fn ($query) => $query->whereNull('ekatalog_url')->orWhere('ekatalog_url', ''))
                    ->count(),
            ],
            'recentProducts' => Product::query()
                ->with('category:id,name')
                ->latest()
                ->limit(5)
                ->get(['id', 'category_id', 'name', 'is_active', 'created_at']),
        ]);
    }
}
