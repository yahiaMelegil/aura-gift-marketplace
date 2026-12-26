<?php

namespace App\Http\Resources;

use App\Models\Product;
use App\Services\ProductImages;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class AdminProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->resource->texts('name'),
            'description' => $this->resource->texts('description'),
            'price_agorot' => $this->price_agorot,
            'badge' => $this->badge,
            'brand' => $this->brand,
            'contents' => $this->contents ?? [],
            'is_available' => $this->is_available,
            'occasion_ids' => $this->resource->occasions->modelKeys(),
            'is_visible' => $this->is_visible,
            'featured_position' => $this->featured_position,
            'media' => [ProductImages::GALLERY => ProductImages::all($this->resource)],
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}
