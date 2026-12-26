<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\SaveBoxItemRequest;
use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Http\JsonResponse;

class BoxItemController extends BuilderOptionController
{
    public function store(SaveBoxItemRequest $request): JsonResponse
    {
        return $this->create($request);
    }

    public function update(SaveBoxItemRequest $request, int $id): JsonResponse
    {
        return $this->change($request, $id);
    }

    protected function model(): string
    {
        return BoxItem::class;
    }

    protected function action(): string
    {
        return 'box_item';
    }

    protected function fields(Packaging|BoxItem|CardStyle $record): array
    {
        assert($record instanceof BoxItem);

        return [
            'slug' => $record->slug,
            'name' => $record->texts('name'),
            'kind' => $record->kind,
            'price_agorot' => $record->price_agorot,
            'slots' => $record->slots,
            'is_available' => $record->is_available,
            'is_visible' => $record->is_visible,
        ];
    }
}
