<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Services\Audit;
use App\Services\ContentVersion;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

class MediaController extends Controller
{
    public function destroy(int $id): Response
    {
        // Who may delete a picture depends on what it belongs to; today only the identity has pictures.
        Gate::authorize('update', Setting::class);

        $media = Media::query()->findOrFail($id);
        $details = ['collection' => $media->collection_name, 'file' => $media->file_name];
        $media->delete();

        ContentVersion::bump();
        Audit::record('media.deleted', $media, $details);

        return response()->noContent();
    }
}
