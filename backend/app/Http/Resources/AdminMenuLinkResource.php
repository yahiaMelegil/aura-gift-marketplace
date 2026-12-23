<?php

namespace App\Http\Resources;

use App\Models\MenuLink;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MenuLink
 */
class AdminMenuLinkResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'location' => $this->location->value,
            'route_key' => $this->route_key->value,
            'label' => $this->resource->labels(),
            'is_visible' => $this->is_visible,
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}
