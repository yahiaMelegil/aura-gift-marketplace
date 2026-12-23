<?php

namespace App\Http\Requests;

use App\Enums\BrandImage;
use App\Models\Setting;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;

/**
 * WebP or PNG only for the identity (they need transparency); SVG and anything else is refused. The type is read
 * from the file's content, not its name, and the size in pixels from its header, before anything is decoded.
 */
class UploadBrandImageRequest extends FormRequest
{
    private const MAX_SIDE = 4096;

    private const MAX_PIXELS = 12_000_000;

    public function authorize(): bool
    {
        return Gate::allows('update', Setting::class);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'file' => ['bail', 'required', 'file', 'max:8192', 'mimetypes:image/png,image/webp', $this->dimensions()],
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
            'file.mimetypes' => __('admin.fields.image_type'),
        ];
    }

    private function dimensions(): Closure
    {
        return function (string $attribute, mixed $file, Closure $fail): void {
            $kind = $this->route('collection');
            $size = $file instanceof UploadedFile ? @getimagesize($file->getRealPath()) : false;

            if (! $kind instanceof BrandImage || $size === false) {
                $fail(__('admin.fields.image_unreadable'));

                return;
            }

            [$width, $height] = $size;

            if ($width < $kind->minWidth() || $height < $kind->minHeight()) {
                $fail(__('admin.fields.image_too_small', ['width' => $kind->minWidth(), 'height' => $kind->minHeight()]));
            } elseif (max($width, $height) > self::MAX_SIDE || $width * $height > self::MAX_PIXELS) {
                $fail(__('admin.fields.image_too_large', ['side' => self::MAX_SIDE]));
            }
        };
    }
}
