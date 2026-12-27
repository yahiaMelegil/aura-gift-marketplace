<?php

namespace App\Http\Requests;

use App\Models\Product;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;

/**
 * WebP, PNG or JPEG. The type is read from the file's content, not its name, and the size in pixels from its
 * header, before anything is decoded.
 */
class UploadProductImageRequest extends FormRequest
{
    private const MAX_SIDE = 4096;

    private const MAX_PIXELS = 12_000_000;

    public function authorize(): bool
    {
        $product = $this->route('product');

        return $product instanceof Product && Gate::allows('update', $product);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'file' => ['bail', 'required', 'file', 'max:8192', 'mimetypes:'.implode(',', $this->types()), $this->dimensions()],
            'alt_ar' => ['nullable', 'string', 'max:160', 'required_with:alt_en'],
            'alt_en' => ['nullable', 'string', 'max:160', 'required_with:alt_ar'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.required' => __('admin.fields.image_required'),
            'file.max' => __('admin.fields.image_too_heavy'),
            'file.uploaded' => __('admin.fields.image_too_heavy'),
            'file.mimetypes' => __('admin.fields.photo_type'),
        ];
    }

    /** @return array{ar: string, en: string}|null */
    public function alt(): ?array
    {
        $ar = $this->validated('alt_ar');
        $en = $this->validated('alt_en');

        return is_string($ar) && is_string($en) ? ['ar' => $ar, 'en' => $en] : null;
    }

    /** @return list<string> */
    protected function types(): array
    {
        return ['image/png', 'image/webp', 'image/jpeg'];
    }

    /** @return array{int, int} */
    protected function minimumSize(): array
    {
        return [720, 720];
    }

    private function dimensions(): Closure
    {
        return function (string $attribute, mixed $file, Closure $fail): void {
            $size = $file instanceof UploadedFile ? @getimagesize($file->getRealPath()) : false;

            if ($size === false) {
                $fail(__('admin.fields.image_unreadable'));

                return;
            }

            [$width, $height] = $size;

            [$minWidth, $minHeight] = $this->minimumSize();

            if ($width < $minWidth || $height < $minHeight) {
                $fail(__('admin.fields.image_too_small', ['width' => $minWidth, 'height' => $minHeight]));
            } elseif (max($width, $height) > self::MAX_SIDE || $width * $height > self::MAX_PIXELS) {
                $fail(__('admin.fields.image_too_large', ['side' => self::MAX_SIDE]));
            }
        };
    }
}
