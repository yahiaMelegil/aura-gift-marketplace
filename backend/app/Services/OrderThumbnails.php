<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;
use Spatie\MediaLibrary\HasMedia;
use Throwable;

/**
 * An order's own copy of a small picture: the live one is deleted when a new one is uploaded. Copies are named
 * after their content, so the same picture is stored once however many orders show it.
 */
final class OrderThumbnails
{
    /** Null when there is no upload, or it cannot be read: an order never fails for a picture. */
    public static function copy(Model&HasMedia $record, string $collection, string $conversion): ?string
    {
        $media = $record->getFirstMedia($collection);

        if (! $media) {
            return null;
        }

        try {
            $source = $media->getPath($conversion);
            $hash = is_file($source) ? hash_file('sha256', $source) : false;

            if ($hash === false) {
                return null;
            }

            $path = 'orders/'.substr($hash, 0, 32).'.'.pathinfo($source, PATHINFO_EXTENSION);
            $disk = Storage::disk('media');

            if (! $disk->exists($path) && ! $disk->put($path, (string) file_get_contents($source))) {
                return null;
            }

            return $path;
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    public static function url(?string $path): ?string
    {
        return $path === null ? null : Storage::disk('media')->url($path);
    }
}
