<?php

namespace App\Http\Controllers;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\BuilderImages;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;

/** Everything the box builder offers, in one response. A picture is null until one is uploaded. */
class BuilderController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return new JsonResponse(['data' => [
            'packagings' => $this->shown(Packaging::query())->map(fn (Packaging $packaging) => [
                'id' => $packaging->id,
                'slug' => $packaging->slug,
                'name' => $packaging->texts('name'),
                'description' => $packaging->texts('description'),
                'price_agorot' => $packaging->price_agorot,
                'capacity' => $packaging->capacity,
                'image' => BuilderImages::first($packaging, 'image'),
            ]),
            'items' => $this->shown(BoxItem::query())->map(fn (BoxItem $item) => [
                'id' => $item->id,
                'slug' => $item->slug,
                'name' => $item->texts('name'),
                'price_agorot' => $item->price_agorot,
                'slots' => $item->slots,
                'is_available' => $item->is_available,
                'image' => BuilderImages::first($item, 'image'),
            ]),
            'card_styles' => $this->shown(CardStyle::query())->map(fn (CardStyle $style) => [
                'id' => $style->id,
                'slug' => $style->slug,
                'name' => $style->texts('name'),
                'price_agorot' => $style->price_agorot,
                'bg_color' => $style->bg_color,
                'ink_color' => $style->ink_color,
                'text_area' => $style->text_area,
                'paper' => BuilderImages::first($style, 'paper'),
                'preview' => BuilderImages::first($style, 'preview'),
            ]),
        ]]);
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @return Collection<int, TModel>
     */
    private function shown(Builder $query): Collection
    {
        return $query->where('is_visible', true)->with('media')->orderBy('sort_order')->orderBy('id')->get()->values();
    }
}
