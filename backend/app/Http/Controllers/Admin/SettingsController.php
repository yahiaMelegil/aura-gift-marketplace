<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BrandImage;
use App\Http\Controllers\Controller;
use App\Http\Requests\SaveSettingsRequest;
use App\Http\Requests\UploadBrandImageRequest;
use App\Models\Setting;
use App\Services\Audit;
use App\Services\BrandImages;
use App\Services\ContentVersion;
use App\Services\SiteSettings;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class SettingsController extends Controller
{
    public function show(): JsonResponse
    {
        Gate::authorize('viewAny', Setting::class);

        return $this->respond();
    }

    public function update(SaveSettingsRequest $request): JsonResponse
    {
        DB::transaction(function () use ($request): void {
            $changes = SiteSettings::update($request->settings());

            if ($changes !== []) {
                ContentVersion::bump();
                Audit::record('settings.updated', null, $changes);
            }
        });

        return $this->respond();
    }

    public function upload(UploadBrandImageRequest $request, BrandImage $collection): JsonResponse
    {
        $media = BrandImages::store($collection, $request->file('file'));
        ContentVersion::bump();
        Audit::record('media.uploaded', $media, ['collection' => $collection->value, 'file' => $media->file_name]);

        return new JsonResponse(['data' => BrandImages::describe($collection, $media)], 201);
    }

    private function respond(): JsonResponse
    {
        return new JsonResponse(['data' => [...SiteSettings::only(SiteSettings::EDITABLE), ...BrandImages::all()]]);
    }
}
