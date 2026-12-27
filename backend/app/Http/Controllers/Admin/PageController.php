<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\SavePageRequest;
use App\Http\Requests\UploadContentImageRequest;
use App\Models\Page;
use App\Services\ContentImages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/** The pages exist with the site: their texts, visibility and share picture are edited. */
class PageController extends ContentController
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Page::class);

        return $this->listPage(Page::query()->with('media')->orderBy('id'), $request, ['title'], $this->present(...));
    }

    public function show(Page $page): JsonResponse
    {
        Gate::authorize('view', $page);

        return $this->respond($page);
    }

    public function update(SavePageRequest $request, Page $page): JsonResponse
    {
        abort_if($request->isStale($page), 409);

        DB::transaction(function () use ($request, $page): void {
            $before = $this->fields($page);
            $page->fill($request->attributesToSave());
            $this->saveIfChanged($page, 'page.updated', $before, fn () => $this->fields($page));
        });

        return $this->respond($page);
    }

    /** The page is named here so the route binds it; the request reads it from there. */
    public function upload(UploadContentImageRequest $request, Page $page): JsonResponse
    {
        return $this->storeImage($request);
    }

    /** @return array<string, mixed> */
    private function fields(Page $page): array
    {
        return [
            'title' => $page->title,
            'lead' => $page->lead,
            'blocks' => $page->blocks ?? [],
            'seo_title' => $page->seo_title,
            'seo_description' => $page->seo_description,
            'is_visible' => $page->is_visible,
        ];
    }

    /** @return array<string, mixed> */
    private function present(Page $page): array
    {
        return [
            'id' => $page->id,
            'key' => $page->key->value,
            ...$this->fields($page),
            'media' => ContentImages::all($page),
            'created_at' => $page->created_at->toIso8601String(),
            'updated_at' => $page->updated_at->toIso8601String(),
        ];
    }

    private function respond(Page $page): JsonResponse
    {
        return new JsonResponse(['data' => $this->present($page->refresh()->load('media'))]);
    }
}
