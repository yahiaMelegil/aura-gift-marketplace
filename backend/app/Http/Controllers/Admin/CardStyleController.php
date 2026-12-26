<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\SaveCardStyleRequest;
use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Http\JsonResponse;

class CardStyleController extends BuilderOptionController
{
    protected bool $keepsOneShown = true;

    public function store(SaveCardStyleRequest $request): JsonResponse
    {
        return $this->create($request);
    }

    public function update(SaveCardStyleRequest $request, int $id): JsonResponse
    {
        return $this->change($request, $id);
    }

    protected function model(): string
    {
        return CardStyle::class;
    }

    protected function action(): string
    {
        return 'card_style';
    }

    protected function fields(Packaging|BoxItem|CardStyle $record): array
    {
        assert($record instanceof CardStyle);

        return [
            'slug' => $record->slug,
            'name' => $record->texts('name'),
            'price_agorot' => $record->price_agorot,
            'bg_color' => $record->bg_color,
            'ink_color' => $record->ink_color,
            'text_area' => $record->text_area,
            'is_visible' => $record->is_visible,
        ];
    }
}
