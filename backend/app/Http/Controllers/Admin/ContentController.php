<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UploadContentImageRequest;
use App\Services\Audit;
use App\Services\ContentImages;
use App\Services\ContentVersion;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

/** What the screens of pages, sections, hero scenes and card notes share. */
abstract class ContentController extends Controller
{
    use ListsRecords {
        applyOrder as protected;
    }

    /**
     * A page of the list, searched in the given JSON columns in both languages.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  list<string>  $columns
     * @param  Closure(TModel): array<string, mixed>  $present
     */
    protected function listPage(Builder $query, Request $request, array $columns, Closure $present): JsonResponse
    {
        $search = mb_strtolower(trim((string) $request->query('search', '')));

        if ($search !== '') {
            // JSON values compare case-sensitively in MySQL, hence LOWER.
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function (Builder $any) use ($columns, $like): void {
                foreach ($columns as $column) {
                    $any->orWhereRaw("LOWER({$column}->>\"$.ar\") LIKE ?", [$like])
                        ->orWhereRaw("LOWER({$column}->>\"$.en\") LIKE ?", [$like]);
                }
            });
        }

        $page = $query->paginate(min(max((int) $request->query('per_page', 25), 1), 100));

        return new JsonResponse([
            'data' => array_map($present, $page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
            ],
        ]);
    }

    /**
     * Saves only a real change, with the new content version and the audit entry. Call inside a transaction.
     *
     * @param  array<string, mixed>  $before
     * @param  Closure(): array<string, mixed>  $snapshot
     */
    protected function saveIfChanged(Model $record, string $action, array $before, Closure $snapshot): void
    {
        $after = $snapshot();

        // Loose: MySQL returns the languages of a text in its own order.
        if ($after == $before) {
            return;
        }

        $record->save();
        ContentVersion::bump();
        Audit::record($action, $record, ['from' => $before, 'to' => $after]);
    }

    protected function storeImage(UploadContentImageRequest $request): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $record = $request->record();
        $media = ContentImages::store($record, $request->collection(), $file, $request->alt());

        ContentVersion::bump();
        Audit::record('media.uploaded', $media, ['collection' => $request->collection(), 'file' => $media->file_name]);

        return new JsonResponse(['data' => ContentImages::describe($record, $media)], 201);
    }
}
