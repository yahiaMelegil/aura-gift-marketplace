<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PageKey;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveSectionRequest;
use App\Http\Requests\UploadContentImageRequest;
use App\Models\Section;
use App\Services\Audit;
use App\Services\ContentImages;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/** The sections are the frontend's layout: edited, shown, hidden and ordered, never created or deleted. */
class SectionController extends ContentController
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Section::class);

        $page = PageKey::tryFrom((string) $request->query('page_key', ''));
        $query = Section::query()->with(['page', 'media'])
            ->when($page !== null, fn ($sections) => $sections->whereRelation('page', 'key', $page->value))
            ->orderBy('page_id')->orderBy('sort_order')->orderBy('id');

        return $this->listPage($query, $request, ['title', 'eyebrow'], $this->present(...));
    }

    public function show(Section $section): JsonResponse
    {
        Gate::authorize('view', $section);

        return $this->respond($section);
    }

    public function update(SaveSectionRequest $request, Section $section): JsonResponse
    {
        abort_if($request->isStale($section), 409);

        DB::transaction(function () use ($request, $section): void {
            $before = $this->fields($section);
            $section->fill($request->attributesToSave());
            $this->saveIfChanged($section, 'section.updated', $before, fn () => $this->fields($section));
        });

        return $this->respond($section);
    }

    public function visibility(Request $request, Section $section): JsonResponse
    {
        Gate::authorize('update', $section);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $section): void {
            $before = $this->fields($section);
            $section->is_visible = (bool) $data['is_visible'];
            $this->saveIfChanged($section, 'section.visibility', $before, fn () => $this->fields($section));
        });

        return $this->respond($section);
    }

    /** Every id of every page, in the wanted order. The order is kept per page. */
    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', Section::class);

        DB::transaction(function () use ($request): void {
            $sections = Section::query()->lockForUpdate()->get()->keyBy('id');
            $ids = $request->ids();

            if (count($ids) !== $sections->count() || array_diff($sections->keys()->all(), $ids) !== []) {
                throw ValidationException::withMessages(['ids' => __('admin.fields.reorder_all')]);
            }

            $positions = [];
            $changed = false;

            foreach ($ids as $id) {
                $section = $sections[$id];
                $positions[$section->page_id] = ($positions[$section->page_id] ?? 0) + 1;
                $section->sort_order = $positions[$section->page_id];

                if ($section->isDirty('sort_order')) {
                    $section->save();
                    $changed = true;
                }
            }

            if ($changed) {
                ContentVersion::bump();
                Audit::record('section.reordered', null, ['ids' => $ids]);
            }
        });

        return response()->noContent();
    }

    /** The section is named here so the route binds it; the request reads it from there. */
    public function upload(UploadContentImageRequest $request, Section $section): JsonResponse
    {
        return $this->storeImage($request);
    }

    /** @return array<string, mixed> */
    private function fields(Section $section): array
    {
        return [
            'eyebrow' => $section->eyebrow,
            'title' => $section->title,
            'body' => $section->body,
            'cta_label' => $section->cta_label,
            'is_visible' => $section->is_visible,
        ];
    }

    /** @return array<string, mixed> */
    private function present(Section $section): array
    {
        $rules = $section->rules();

        return [
            'id' => $section->id,
            'page_key' => $section->page->key->value,
            'key' => $section->key,
            ...$this->fields($section),
            'min_items' => $rules->minItems,
            'max_items' => $rules->maxItems,
            'media' => (object) ContentImages::all($section),
            'created_at' => $section->created_at->toIso8601String(),
            'updated_at' => $section->updated_at->toIso8601String(),
        ];
    }

    private function respond(Section $section): JsonResponse
    {
        return new JsonResponse(['data' => $this->present($section->refresh()->load(['page', 'media']))]);
    }
}
