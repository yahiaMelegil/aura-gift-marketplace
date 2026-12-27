<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveHeroSceneRequest;
use App\Http\Requests\UploadContentImageRequest;
use App\Models\HeroScene;
use App\Services\Audit;
use App\Services\ContentImages;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/** Three scenes: edited, pictured and ordered, never created or deleted. */
class HeroSceneController extends ContentController
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', HeroScene::class);

        return $this->listPage(HeroScene::query()->with('media')->orderBy('sort_order')->orderBy('id'), $request, ['label', 'message'], $this->present(...));
    }

    public function show(HeroScene $heroScene): JsonResponse
    {
        Gate::authorize('view', $heroScene);

        return $this->respond($heroScene);
    }

    public function update(SaveHeroSceneRequest $request, HeroScene $heroScene): JsonResponse
    {
        abort_if($request->isStale($heroScene), 409);

        DB::transaction(function () use ($request, $heroScene): void {
            $before = $this->fields($heroScene);
            $heroScene->fill($request->attributesToSave());
            $this->saveIfChanged($heroScene, 'hero_scene.updated', $before, fn () => $this->fields($heroScene));
        });

        return $this->respond($heroScene);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', HeroScene::class);

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder(HeroScene::query(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('hero_scene.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    /** The heroScene is named here so the route binds it; the request reads it from there. */
    public function upload(UploadContentImageRequest $request, HeroScene $heroScene): JsonResponse
    {
        return $this->storeImage($request);
    }

    /** @return array<string, mixed> */
    private function fields(HeroScene $scene): array
    {
        return [
            'label' => $scene->label,
            'message' => $scene->message,
            'alt' => $scene->alt,
            'occasion_id' => $scene->occasion_id,
            'card_x' => $scene->card_x,
            'card_y' => $scene->card_y,
            'card_rotate' => $scene->card_rotate,
            'tint_color' => $scene->tint_color,
        ];
    }

    /** @return array<string, mixed> */
    private function present(HeroScene $scene): array
    {
        return [
            'id' => $scene->id,
            'slug' => $scene->slug,
            ...$this->fields($scene),
            'media' => ContentImages::all($scene),
            'created_at' => $scene->created_at->toIso8601String(),
            'updated_at' => $scene->updated_at->toIso8601String(),
        ];
    }

    private function respond(HeroScene $scene): JsonResponse
    {
        return new JsonResponse(['data' => $this->present($scene->refresh()->load('media'))]);
    }
}
