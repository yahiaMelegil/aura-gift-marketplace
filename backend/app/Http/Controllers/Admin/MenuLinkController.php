<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveMenuLinkRequest;
use App\Http\Resources\AdminMenuLinkResource;
use App\Models\MenuLink;
use App\Services\Audit;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class MenuLinkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', MenuLink::class);

        $search = mb_strtolower(trim((string) $request->query('search', '')));
        $page = MenuLink::query()
            ->when($search !== '', function ($query) use ($search): void {
                // JSON values compare case-sensitively in MySQL, hence LOWER.
                $like = '%'.addcslashes($search, '%_\\').'%';
                $query->whereRaw('(LOWER(label->>"$.ar") LIKE ? OR LOWER(label->>"$.en") LIKE ?)', [$like, $like]);
            })
            ->orderByRaw("FIELD(location, 'header', 'footer')")->orderBy('sort_order')->orderBy('id')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => AdminMenuLinkResource::collection($page->items())->resolve(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    public function show(MenuLink $menuLink): JsonResponse
    {
        Gate::authorize('view', $menuLink);

        return $this->respond($menuLink);
    }

    public function store(SaveMenuLinkRequest $request): JsonResponse
    {
        $link = DB::transaction(function () use ($request): MenuLink {
            $link = new MenuLink($request->attributesToSave());
            $link->sort_order = $this->nextPosition($request->string('location')->value());
            $link->save();

            ContentVersion::bump();
            Audit::record('menu_link.created', $link, $this->snapshot($link));

            return $link;
        });

        return $this->respond($link, 201);
    }

    public function update(SaveMenuLinkRequest $request, MenuLink $menuLink): JsonResponse
    {
        abort_if($request->isStale($menuLink), 409);

        DB::transaction(function () use ($request, $menuLink): void {
            $before = $this->snapshot($menuLink);
            $location = $menuLink->location;
            $menuLink->fill($request->attributesToSave());

            // Moved to the other menu: it goes to its end.
            if ($menuLink->location !== $location) {
                $menuLink->sort_order = $this->nextPosition($menuLink->location->value);
            }

            $this->saveIfChanged($menuLink, 'menu_link.updated', $before);
        });

        return $this->respond($menuLink);
    }

    public function visibility(Request $request, MenuLink $menuLink): JsonResponse
    {
        Gate::authorize('update', $menuLink);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $menuLink): void {
            $before = $this->snapshot($menuLink);
            $menuLink->is_visible = (bool) $data['is_visible'];
            $this->saveIfChanged($menuLink, 'menu_link.visibility', $before);
        });

        return $this->respond($menuLink);
    }

    /**
     * Every id, in the wanted order. The order is kept per menu.
     */
    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', MenuLink::class);

        DB::transaction(function () use ($request): void {
            $links = MenuLink::query()->lockForUpdate()->get()->keyBy('id');
            $ids = $request->ids();

            if (count($ids) !== $links->count() || array_diff($links->keys()->all(), $ids) !== []) {
                throw ValidationException::withMessages(['ids' => __('admin.fields.reorder_all')]);
            }

            $positions = [];
            $changed = false;

            foreach ($ids as $id) {
                $link = $links[$id];
                $positions[$link->location->value] = ($positions[$link->location->value] ?? 0) + 1;
                $link->sort_order = $positions[$link->location->value];

                if ($link->isDirty('sort_order')) {
                    $link->save();
                    $changed = true;
                }
            }

            if ($changed) {
                ContentVersion::bump();
                Audit::record('menu_link.reordered', null, ['ids' => $ids]);
            }
        });

        return response()->noContent();
    }

    public function destroy(MenuLink $menuLink): Response
    {
        Gate::authorize('delete', $menuLink);

        DB::transaction(function () use ($menuLink): void {
            $details = $this->snapshot($menuLink);
            $menuLink->delete();

            ContentVersion::bump();
            Audit::record('menu_link.deleted', $menuLink, $details);
        });

        return response()->noContent();
    }

    /**
     * @param  array<string, mixed>  $before
     */
    private function saveIfChanged(MenuLink $link, string $action, array $before): void
    {
        $after = $this->snapshot($link);

        if ($after == $before) {
            return;
        }

        $link->save();
        ContentVersion::bump();
        Audit::record($action, $link, ['from' => $before, 'to' => $after]);
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(MenuLink $link): array
    {
        return [
            'location' => $link->location->value,
            'route_key' => $link->route_key->value,
            'label' => $link->labels(),
            'is_visible' => $link->is_visible,
        ];
    }

    private function nextPosition(string $location): int
    {
        return (int) MenuLink::query()->where('location', $location)->lockForUpdate()->max('sort_order') + 1;
    }

    private function respond(MenuLink $link, int $status = 200): JsonResponse
    {
        return new JsonResponse(['data' => (new AdminMenuLinkResource($link))->resolve()], $status);
    }
}
