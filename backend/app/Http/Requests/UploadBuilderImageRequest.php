<?php

namespace App\Http\Requests;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\BuilderImages;
use Illuminate\Support\Facades\Gate;

/** The same files as a box picture; the smallest accepted size is the largest copy of the collection. */
class UploadBuilderImageRequest extends UploadProductImageRequest
{
    private const MODELS = ['packagings' => Packaging::class, 'box-items' => BoxItem::class, 'card-styles' => CardStyle::class];

    public function authorize(): bool
    {
        return Gate::allows('update', $this->optionClass());
    }

    /** @return array{int, int} */
    protected function minimumSize(): array
    {
        return BuilderImages::collections($this->optionClass())[(string) $this->route('collection')][0];
    }

    /** @return class-string<Packaging|BoxItem|CardStyle> */
    private function optionClass(): string
    {
        // admin/{kind}/{id}/media/{collection}
        return self::MODELS[$this->segment(4)];
    }
}
