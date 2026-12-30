<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\LastVisibleOption;
use App\Http\Controllers\Controller;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveDeliveryAreaRequest;
use App\Models\DeliveryArea;
use App\Services\Audit;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/** Delivery areas and their fees. One stays active, or nothing could be ordered. */
class DeliveryAreaController extends Controller
{
    use ListsRecords;

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', DeliveryArea::class);

        $query = DeliveryArea::query();
        $search = mb_strtolower(trim((string) $request->query('search', '')));

        if ($search !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->whereRaw('(LOWER(name->>"$.ar") LIKE ? OR LOWER(name->>"$.en") LIKE ?)', [$like, $like]);
        }

        $page = $query->orderBy('sort_order')->orderBy('id')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => array_map(fn (DeliveryArea $area) => $this->present($area), $page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        Gate::authorize('view', DeliveryArea::class);

        return new JsonResponse(['data' => $this->present(DeliveryArea::query()->findOrFail($id))]);
    }

    public function store(SaveDeliveryAreaRequest $request): JsonResponse
    {
        $area = DB::transaction(function () use ($request): DeliveryArea {
            $area = new DeliveryArea($request->attributesToSave());
            $area->sort_order = (int) DeliveryArea::query()->lockForUpdate()->max('sort_order') + 1;
            $area->save();

            ContentVersion::bump();
            Audit::record('delivery_area.created', $area, $this->fields($area));

            return $area;
        });

        return new JsonResponse(['data' => $this->present($area)], 201);
    }

    public function update(SaveDeliveryAreaRequest $request, int $id): JsonResponse
    {
        $area = DeliveryArea::query()->findOrFail($id);
        abort_if($request->isStale($area), 409);

        DB::transaction(function () use ($request, $area): void {
            $before = $this->fields($area);
            $area->fill($request->attributesToSave());
            $this->save($area, 'delivery_area.updated', $before);
        }, 3);

        return new JsonResponse(['data' => $this->present($area)]);
    }

    public function visibility(Request $request, int $id): JsonResponse
    {
        Gate::authorize('update', DeliveryArea::class);
        $area = DeliveryArea::query()->findOrFail($id);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $area): void {
            $before = $this->fields($area);
            $area->is_active = (bool) $data['is_visible'];
            $this->save($area, 'delivery_area.visibility', $before);
        }, 3);

        return new JsonResponse(['data' => $this->present($area)]);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', DeliveryArea::class);

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder(DeliveryArea::query(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('delivery_area.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    public function destroy(int $id): Response
    {
        Gate::authorize('delete', DeliveryArea::class);
        $area = DeliveryArea::query()->findOrFail($id);

        DB::transaction(function () use ($area): void {
            $this->keepOneActive($area);
            $details = $this->fields($area);
            $area->delete();

            ContentVersion::bump();
            Audit::record('delivery_area.deleted', $area, $details);
        }, 3);

        return response()->noContent();
    }

    /**
     * @param  array<string, mixed>  $before
     */
    private function save(DeliveryArea $area, string $action, array $before): void
    {
        $after = $this->fields($area);

        if ($after == $before) {
            return;
        }

        if (! $area->is_active) {
            $this->keepOneActive($area);
        }

        $area->save();
        ContentVersion::bump();
        Audit::record($action, $area, ['from' => $before, 'to' => $after]);
    }

    /** Call inside the transaction, before writing: the active rows stay locked. */
    private function keepOneActive(DeliveryArea $area): void
    {
        $active = DeliveryArea::query()->where('is_active', true)->lockForUpdate()->pluck('id');

        if ($active->all() === [$area->id]) {
            throw new LastVisibleOption('delivery_area');
        }
    }

    /** @return array{name: array{ar: string, en: string}, fee_agorot: int, is_active: bool} */
    private function fields(DeliveryArea $area): array
    {
        return ['name' => $area->texts(), 'fee_agorot' => $area->fee_agorot, 'is_active' => $area->is_active];
    }

    /** @return array<string, mixed> */
    private function present(DeliveryArea $area): array
    {
        return [
            'id' => $area->id,
            ...$this->fields($area),
            'created_at' => $area->created_at->toIso8601String(),
            'updated_at' => $area->updated_at->toIso8601String(),
        ];
    }
}
