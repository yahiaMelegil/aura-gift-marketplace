<?php

namespace App\Http\Controllers;

use App\Models\Occasion;
use App\Models\Product;
use App\Services\ProductImages;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The public catalog: visible boxes and occasions, both languages in every response. */
class CatalogController extends Controller
{
    public function products(Request $request): JsonResponse
    {
        $occasion = $request->query('occasion');

        $products = Product::query()
            ->where('is_visible', true)
            ->with(['media', 'occasions' => fn ($query) => $query->where('is_visible', true)])
            // An unknown or hidden occasion has no boxes.
            ->when(is_string($occasion) && $occasion !== '', fn (Builder $query) => $query->whereHas(
                'occasions',
                fn (Builder $q) => $q->where('slug', $occasion)->where('is_visible', true),
            ))
            ->orderBy('sort_order')->orderBy('id')
            ->get();

        return new JsonResponse(['data' => $products->map(fn (Product $product) => [
            'id' => $product->id,
            'slug' => $product->slug,
            'name' => $product->texts('name'),
            'description' => $product->texts('description'),
            'price_agorot' => $product->price_agorot,
            'badge' => $product->badge,
            'brand' => $product->brand,
            'contents' => $product->contents ?? [],
            'is_available' => $product->is_available,
            'featured_position' => $product->featured_position,
            'images' => ProductImages::all($product),
            'occasions' => $product->occasions->pluck('slug')->all(),
        ])->values()]);
    }

    public function occasions(): JsonResponse
    {
        $occasions = Occasion::query()
            ->where('is_visible', true)
            ->withCount(['products' => fn (Builder $query) => $query->where('is_visible', true)])
            ->orderBy('sort_order')->orderBy('id')
            ->get();

        return new JsonResponse(['data' => $occasions->map(fn (Occasion $occasion) => [
            'slug' => $occasion->slug,
            'name' => $occasion->names(),
            'products_count' => (int) $occasion->products_count,
            'show_on_home' => $occasion->show_on_home,
        ])->values()]);
    }
}
