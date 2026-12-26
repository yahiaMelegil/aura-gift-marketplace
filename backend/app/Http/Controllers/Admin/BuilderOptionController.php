<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\LastVisibleOption;
use App\Http\Controllers\Controller;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveBuilderOptionRequest;
use App\Http\Requests\UploadBuilderImageRequest;
use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\Audit;
use App\Services\BuilderImages;
use App\Services\ContentVersion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * The admin endpoints the three kinds of builder option share. A kind says which model it is, what its form holds
 * and how the audit log names it.
 */
abstract class BuilderOptionController extends Controller
{
    use ListsRecords;

    /** Whether the builder needs at least one of this kind on show. */
    protected bool $keepsOneShown = false;

    /** @return class-string<Packaging|BoxItem|CardStyle> */
    abstract protected function model(): string;

    /** The record as the panel reads it, without its id, dates and pictures. */
    /** @return array<string, mixed> */
    abstract protected function fields(Packaging|BoxItem|CardStyle $record): array;

    abstract protected function action(): string;

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', $this->model());

        $query = $this->records()->with('media');
        $this->searchByName($query, $request);
        $page = $query->orderBy('sort_order')->orderBy('id')
            ->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => array_map(function (Model $record): array {
                assert($record instanceof Packaging || $record instanceof BoxItem || $record instanceof CardStyle);

                return $this->present($record);
            }, $page->items()),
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
        Gate::authorize('view', $this->model());

        return $this->respond($this->find($id));
    }

    protected function create(SaveBuilderOptionRequest $request): JsonResponse
    {
        $record = DB::transaction(function () use ($request): Packaging|BoxItem|CardStyle {
            $model = $this->model();
            $record = new $model($request->attributesToSave());
            $record->sort_order = (int) $model::query()->lockForUpdate()->max('sort_order') + 1;
            $record->save();

            ContentVersion::bump();
            Audit::record($this->action().'.created', $record, $this->fields($record));

            return $record;
        });

        return $this->respond($record, 201);
    }

    protected function change(SaveBuilderOptionRequest $request, int $id): JsonResponse
    {
        $record = $this->find($id);
        abort_if($request->isStale($record), 409);

        DB::transaction(function () use ($request, $record): void {
            $before = $this->fields($record);
            $record->fill($request->attributesToSave());

            if (! $record->is_visible) {
                $this->keepOneShown($record);
            }

            $this->saveIfChanged($record, $this->action().'.updated', $before);
        }, 3);

        return $this->respond($record);
    }

    public function visibility(Request $request, int $id): JsonResponse
    {
        Gate::authorize('update', $this->model());
        $record = $this->find($id);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $record): void {
            $before = $this->fields($record);
            $record->is_visible = (bool) $data['is_visible'];

            if (! $record->is_visible) {
                $this->keepOneShown($record);
            }

            $this->saveIfChanged($record, $this->action().'.visibility', $before);
        }, 3);

        return $this->respond($record);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', $this->model());

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder($this->records(), $request->ids())) {
                ContentVersion::bump();
                Audit::record($this->action().'.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    public function destroy(int $id): Response
    {
        Gate::authorize('delete', $this->model());
        $record = $this->find($id);

        DB::transaction(function () use ($record): void {
            $this->keepOneShown($record);
            $details = $this->fields($record);
            // A soft delete: the pictures stay for old orders.
            $record->delete();

            ContentVersion::bump();
            Audit::record($this->action().'.deleted', $record, $details);
        }, 3);

        return response()->noContent();
    }

    public function upload(UploadBuilderImageRequest $request, int $id, string $collection): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $record = $this->find($id);
        $media = BuilderImages::store($record, $collection, $file, $request->alt());

        ContentVersion::bump();
        Audit::record('media.uploaded', $media, ['collection' => $collection, 'file' => $media->file_name, $this->action() => $record->id]);

        return new JsonResponse(['data' => BuilderImages::describe($record::class, $media)], 201);
    }

    /**
     * The kind's table as a plain query, which the shared list and order helpers take.
     *
     * @return Builder<Model>
     */
    private function records(): Builder
    {
        /** @var Model $model */
        $model = new ($this->model());

        return $model->newQuery();
    }

    private function find(int $id): Packaging|BoxItem|CardStyle
    {
        return $this->model()::query()->findOrFail($id);
    }

    /**
     * Refuses to take the last one off the site. Call inside the transaction, before writing: the shown rows stay
     * locked, so two admins removing the last two at once are taken one after the other.
     */
    private function keepOneShown(Packaging|BoxItem|CardStyle $record): void
    {
        if (! $this->keepsOneShown) {
            return;
        }

        $shown = $this->records()->where('is_visible', true)->lockForUpdate()->pluck('id');

        if ($shown->all() === [$record->id]) {
            throw new LastVisibleOption($this->action());
        }
    }

    /**
     * @param  array<string, mixed>  $before
     */
    private function saveIfChanged(Packaging|BoxItem|CardStyle $record, string $action, array $before): void
    {
        $after = $this->fields($record);

        if ($after == $before) {
            return;
        }

        $record->save();
        ContentVersion::bump();
        Audit::record($action, $record, ['from' => $before, 'to' => $after]);
    }

    /** @return array<string, mixed> */
    private function present(Packaging|BoxItem|CardStyle $record): array
    {
        $media = [];

        foreach (array_keys(BuilderImages::collections($record::class)) as $collection) {
            $image = BuilderImages::first($record, $collection);
            $media[$collection] = $image ? [$image] : [];
        }

        return [
            'id' => $record->id,
            ...$this->fields($record),
            'media' => $media,
            'created_at' => $record->created_at->toIso8601String(),
            'updated_at' => $record->updated_at->toIso8601String(),
        ];
    }

    private function respond(Packaging|BoxItem|CardStyle $record, int $status = 200): JsonResponse
    {
        $record->load('media');

        return new JsonResponse(['data' => $this->present($record)], $status);
    }
}
