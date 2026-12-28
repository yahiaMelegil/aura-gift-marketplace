<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\ContentRule;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveSectionItemRequest;
use App\Http\Requests\UploadContentImageRequest;
use App\Models\Section;
use App\Models\SectionItem;
use App\Services\Audit;
use App\Services\ContentImages;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * The items of a section, within its count: a fixed section keeps them all shown, in place; the others keep at least
 * one shown and no more than their maximum.
 */
class SectionItemController extends ContentController
{
    public function index(Section $section): JsonResponse
    {
        Gate::authorize('viewAny', SectionItem::class);

        $items = $section->items()->with('media')->orderBy('sort_order')->orderBy('id')->get();

        return new JsonResponse(['data' => $items->map(fn (SectionItem $item) => $this->present($section, $item))->values()]);
    }

    public function store(SaveSectionItemRequest $request, Section $section): JsonResponse
    {
        $item = DB::transaction(function () use ($request, $section): SectionItem {
            $rules = $section->rules();
            $items = $section->items()->lockForUpdate()->get();

            if ($rules->isFixed() || $rules->maxItems === 0) {
                throw new ContentRule('fixed_items');
            }

            if ($items->count() >= $rules->maxItems) {
                throw new ContentRule('item_limit');
            }

            $item = $section->items()->make($request->attributesToSave());
            $item->sort_order = (int) $items->max('sort_order') + 1;
            $item->save();

            ContentVersion::bump();
            Audit::record('section_item.created', $item, $this->fields($item));

            return $item;
        });

        return $this->respond($section, $item, 201);
    }

    public function update(SaveSectionItemRequest $request, Section $section, int $id): JsonResponse
    {
        $item = DB::transaction(function () use ($request, $section, $id): SectionItem {
            $item = $section->items()->lockForUpdate()->findOrFail($id);
            $before = $this->fields($item);
            $item->fill($request->attributesToSave());

            if (! $item->is_visible) {
                if ($section->rules()->isFixed()) {
                    throw ValidationException::withMessages(['is_visible' => __('admin.fields.item_not_hideable')]);
                }

                $this->keepOneShown($section, $item);
            }

            $this->saveIfChanged($item, 'section_item.updated', $before, fn () => $this->fields($item));

            return $item;
        });

        return $this->respond($section, $item);
    }

    public function destroy(Section $section, int $id): Response
    {
        Gate::authorize('delete', SectionItem::class);

        DB::transaction(function () use ($section, $id): void {
            $item = $section->items()->lockForUpdate()->findOrFail($id);

            if ($section->rules()->isFixed()) {
                throw new ContentRule('fixed_items');
            }

            $this->keepOneShown($section, $item);
            $details = $this->fields($item);
            // Its picture goes with it.
            $item->delete();

            ContentVersion::bump();
            Audit::record('section_item.deleted', $item, $details);
        });

        return response()->noContent();
    }

    public function reorder(ReorderRequest $request, Section $section): Response
    {
        Gate::authorize('update', SectionItem::class);

        if ($section->rules()->isFixed()) {
            throw ValidationException::withMessages(['ids' => __('admin.fields.item_order_fixed')]);
        }

        DB::transaction(function () use ($request, $section): void {
            if ($this->applyOrder($section->items()->getQuery(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('section_item.reordered', $section, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    /** The section is named here so the route binds it; the request reads it from there. */
    public function upload(UploadContentImageRequest $request, Section $section): JsonResponse
    {
        return $this->storeImage($request);
    }

    /** Refuses to leave the section with nothing to show. Call inside the transaction, before writing. */
    private function keepOneShown(Section $section, SectionItem $item): void
    {
        $shown = $section->items()->where('is_visible', true)->lockForUpdate()->pluck('id');

        if ($section->rules()->minItems > 0 && $shown->all() === [$item->id]) {
            throw new ContentRule('last_visible');
        }
    }

    /** @return array<string, mixed> */
    private function fields(SectionItem $item): array
    {
        return ['title' => $item->title, 'text' => $item->text, 'is_visible' => $item->is_visible];
    }

    /** @return array<string, mixed> */
    private function present(Section $section, SectionItem $item): array
    {
        $item->setRelation('section', $section);

        return ['id' => $item->id, ...$this->fields($item), 'image' => ContentImages::first($item, 'image')];
    }

    private function respond(Section $section, SectionItem $item, int $status = 200): JsonResponse
    {
        return new JsonResponse(['data' => $this->present($section, $item->refresh()->load('media'))], $status);
    }
}
