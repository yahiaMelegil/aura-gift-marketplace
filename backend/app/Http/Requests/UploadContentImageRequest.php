<?php

namespace App\Http\Requests;

use App\Models\HeroScene;
use App\Models\Page;
use App\Models\Section;
use App\Models\SectionItem;
use Illuminate\Support\Facades\Gate;

/**
 * A picture of a page, a section, an item or a hero scene. A collection the record does not have is a 404.
 * The smallest accepted size is the main copy; the hero artwork must be a cut-out, so no JPEG there.
 */
class UploadContentImageRequest extends UploadProductImageRequest
{
    public function authorize(): bool
    {
        return Gate::allows('update', $this->record()::class);
    }

    public function record(): HeroScene|Page|Section|SectionItem
    {
        $scene = $this->route('heroScene');
        $page = $this->route('page');
        $section = $this->route('section');

        if ($scene instanceof HeroScene) {
            return $scene;
        }

        if ($page instanceof Page) {
            return $page;
        }

        assert($section instanceof Section);
        $item = $this->route('id');

        return $item === null ? $section : $section->items()->findOrFail((int) $item);
    }

    public function collection(): string
    {
        return (string) ($this->route('collection') ?? 'image');
    }

    /** @return list<string> */
    protected function types(): array
    {
        return $this->record() instanceof HeroScene ? ['image/png', 'image/webp'] : parent::types();
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->record() instanceof HeroScene
            ? ['file.mimetypes' => __('admin.fields.cut_out_type')] + parent::messages()
            : parent::messages();
    }

    /** @return array{int, int} */
    protected function minimumSize(): array
    {
        $record = $this->record();
        $sizes = $record->imageSizes()[$this->collection()] ?? abort(404);
        [$width, $height] = $sizes[0];

        // An uncropped picture keeps its proportions, so only its width and a fair height are asked for.
        return $record->cropsImages() ? [$width, $height] : [$width, 400];
    }
}
