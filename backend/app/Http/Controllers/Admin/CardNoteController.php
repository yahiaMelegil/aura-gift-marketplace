<?php

namespace App\Http\Controllers\Admin;

use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveCardNoteRequest;
use App\Models\CardNote;
use App\Services\Audit;
use App\Services\ContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CardNoteController extends ContentController
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', CardNote::class);

        $query = CardNote::query()->orderBy('sort_order')->orderBy('id')
            ->when($request->filled('occasion_id'), fn ($notes) => $notes->where('occasion_id', (int) $request->query('occasion_id')));

        return $this->listPage($query, $request, ['recipient', 'body', 'sender'], $this->present(...));
    }

    public function show(CardNote $cardNote): JsonResponse
    {
        Gate::authorize('view', $cardNote);

        return $this->respond($cardNote);
    }

    public function store(SaveCardNoteRequest $request): JsonResponse
    {
        $note = DB::transaction(function () use ($request): CardNote {
            $note = new CardNote($request->attributesToSave());
            $note->sort_order = (int) CardNote::query()->lockForUpdate()->max('sort_order') + 1;
            $note->save();

            ContentVersion::bump();
            Audit::record('card_note.created', $note, $this->fields($note));

            return $note;
        });

        return $this->respond($note, 201);
    }

    public function update(SaveCardNoteRequest $request, CardNote $cardNote): JsonResponse
    {
        abort_if($request->isStale($cardNote), 409);

        DB::transaction(function () use ($request, $cardNote): void {
            $before = $this->fields($cardNote);
            $cardNote->fill($request->attributesToSave());
            $this->saveIfChanged($cardNote, 'card_note.updated', $before, fn () => $this->fields($cardNote));
        });

        return $this->respond($cardNote);
    }

    public function visibility(Request $request, CardNote $cardNote): JsonResponse
    {
        Gate::authorize('update', $cardNote);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $cardNote): void {
            $before = $this->fields($cardNote);
            $cardNote->is_visible = (bool) $data['is_visible'];
            $this->saveIfChanged($cardNote, 'card_note.visibility', $before, fn () => $this->fields($cardNote));
        });

        return $this->respond($cardNote);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', CardNote::class);

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder(CardNote::query(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('card_note.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    public function destroy(CardNote $cardNote): Response
    {
        Gate::authorize('delete', $cardNote);

        DB::transaction(function () use ($cardNote): void {
            $details = $this->fields($cardNote);
            $cardNote->delete();

            ContentVersion::bump();
            Audit::record('card_note.deleted', $cardNote, $details);
        });

        return response()->noContent();
    }

    /** @return array<string, mixed> */
    private function fields(CardNote $note): array
    {
        return [
            'occasion_id' => $note->occasion_id,
            'recipient' => $note->recipient,
            'body' => $note->body,
            'sender' => $note->sender,
            'is_visible' => $note->is_visible,
        ];
    }

    /** @return array<string, mixed> */
    private function present(CardNote $note): array
    {
        return [
            'id' => $note->id,
            ...$this->fields($note),
            'created_at' => $note->created_at->toIso8601String(),
            'updated_at' => $note->updated_at->toIso8601String(),
        ];
    }

    private function respond(CardNote $note, int $status = 200): JsonResponse
    {
        return new JsonResponse(['data' => $this->present($note->refresh())], $status);
    }
}
