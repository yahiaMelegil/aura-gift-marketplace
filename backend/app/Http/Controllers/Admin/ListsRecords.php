<?php

namespace App\Http\Controllers\Admin;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Validation\ValidationException;

/** What the sortable lists of the admin panel share: pages, search in both languages and reordering. */
trait ListsRecords
{
    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     */
    private function searchByName(Builder $query, Request $request): void
    {
        $search = mb_strtolower(trim((string) $request->query('search', '')));

        if ($search !== '') {
            // JSON values compare case-sensitively in MySQL, hence LOWER.
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->whereRaw('(LOWER(name->>"$.ar") LIKE ? OR LOWER(name->>"$.en") LIKE ? OR slug LIKE ?)', [$like, $like, $like]);
        }
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  class-string<JsonResource>  $resource
     */
    private function paginated(Builder $query, Request $request, string $resource): JsonResponse
    {
        $page = $query->orderBy('sort_order')->orderBy('id')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => $resource::collection($page->items())->resolve(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    /**
     * Saves the new order. Call inside a transaction.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  list<int>  $ids  Every record, in the wanted order.
     * @return bool Whether anything moved.
     */
    private function applyOrder(Builder $query, array $ids): bool
    {
        $records = $query->lockForUpdate()->get()->keyBy(fn (Model $record) => (int) $record->getKey());

        if (count($ids) !== $records->count() || array_diff($records->keys()->all(), $ids) !== []) {
            throw ValidationException::withMessages(['ids' => __('admin.fields.reorder_all')]);
        }

        $changed = false;

        foreach ($ids as $index => $id) {
            $record = $records[$id];
            $record->setAttribute('sort_order', $index + 1);

            if ($record->isDirty('sort_order')) {
                $record->save();
                $changed = true;
            }
        }

        return $changed;
    }
}
