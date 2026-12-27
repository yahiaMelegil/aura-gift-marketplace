<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveOccasionRequest;
use App\Http\Resources\AdminOccasionResource;
use App\Models\CardNote;
use App\Models\Occasion;
use App\Services\Audit;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class OccasionController extends Controller
{
    use ListsRecords;

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Occasion::class);

        $query = Occasion::query();
        $this->searchByName($query, $request);

        return $this->paginated($query, $request, AdminOccasionResource::class);
    }

    public function show(Occasion $occasion): JsonResponse
    {
        Gate::authorize('view', $occasion);

        return $this->respond($occasion);
    }

    public function store(SaveOccasionRequest $request): JsonResponse
    {
        $occasion = DB::transaction(function () use ($request): Occasion {
            $occasion = new Occasion($request->attributesToSave() + ['show_on_home' => true]);
            $occasion->sort_order = (int) Occasion::query()->lockForUpdate()->max('sort_order') + 1;
            $occasion->save();

            ContentVersion::bump();
            Audit::record('occasion.created', $occasion, $this->snapshot($occasion));

            return $occasion;
        });

        return $this->respond($occasion, 201);
    }

    public function update(SaveOccasionRequest $request, Occasion $occasion): JsonResponse
    {
        abort_if($request->isStale($occasion), 409);

        DB::transaction(function () use ($request, $occasion): void {
            $before = $this->snapshot($occasion);
            $occasion->fill($request->attributesToSave());
            $this->saveIfChanged($occasion, 'occasion.updated', $before);
        });

        return $this->respond($occasion);
    }

    public function visibility(Request $request, Occasion $occasion): JsonResponse
    {
        Gate::authorize('update', $occasion);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $occasion): void {
            $before = $this->snapshot($occasion);
            $occasion->is_visible = (bool) $data['is_visible'];
            $this->saveIfChanged($occasion, 'occasion.visibility', $before);
        });

        return $this->respond($occasion);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', Occasion::class);

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder(Occasion::query(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('occasion.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    /** An occasion that still has boxes or card notes stays: move or delete them first. */
    public function destroy(Occasion $occasion): Response
    {
        Gate::authorize('delete', $occasion);
        abort_if($occasion->products()->exists() || CardNote::query()->where('occasion_id', $occasion->id)->exists(), 409);

        DB::transaction(function () use ($occasion): void {
            $details = $this->snapshot($occasion);
            $occasion->delete();

            ContentVersion::bump();
            Audit::record('occasion.deleted', $occasion, $details);
        });

        return response()->noContent();
    }

    /**
     * @param  array<string, mixed>  $before
     */
    private function saveIfChanged(Occasion $occasion, string $action, array $before): void
    {
        $after = $this->snapshot($occasion);

        if ($after == $before) {
            return;
        }

        $occasion->save();
        ContentVersion::bump();
        Audit::record($action, $occasion, ['from' => $before, 'to' => $after]);
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(Occasion $occasion): array
    {
        return ['slug' => $occasion->slug, 'name' => $occasion->names(), 'is_visible' => $occasion->is_visible, 'show_on_home' => $occasion->show_on_home];
    }

    private function respond(Occasion $occasion, int $status = 200): JsonResponse
    {
        return new JsonResponse(['data' => (new AdminOccasionResource($occasion))->resolve()], $status);
    }
}
