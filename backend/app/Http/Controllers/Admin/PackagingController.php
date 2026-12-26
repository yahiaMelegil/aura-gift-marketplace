<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\SavePackagingRequest;
use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Http\JsonResponse;

class PackagingController extends BuilderOptionController
{
    protected bool $keepsOneShown = true;

    public function store(SavePackagingRequest $request): JsonResponse
    {
        return $this->create($request);
    }

    public function update(SavePackagingRequest $request, int $id): JsonResponse
    {
        return $this->change($request, $id);
    }

    protected function model(): string
    {
        return Packaging::class;
    }

    protected function action(): string
    {
        return 'packaging';
    }

    protected function fields(Packaging|BoxItem|CardStyle $record): array
    {
        assert($record instanceof Packaging);

        return [
            'slug' => $record->slug,
            'name' => $record->texts('name'),
            'description' => $record->texts('description'),
            'price_agorot' => $record->price_agorot,
            'capacity' => $record->capacity,
            'is_visible' => $record->is_visible,
        ];
    }
}
