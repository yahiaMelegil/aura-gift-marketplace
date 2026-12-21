<?php

use Spatie\Image\Image;

// The pictures uploaded from the admin panel become WebP. This proves the container can do it.

it('has gd with WebP support', function () {
    expect(extension_loaded('gd'))->toBeTrue()
        ->and(gd_info()['WebP Support'])->toBeTrue()
        ->and(extension_loaded('exif'))->toBeTrue();
});

it('resizes a picture and saves it as a real WebP file', function () {
    $dir = sys_get_temp_dir().'/aura-image-'.bin2hex(random_bytes(4));
    mkdir($dir);
    $source = "$dir/source.png";
    $target = "$dir/result.webp";

    $canvas = imagecreatetruecolor(1200, 800);
    imagefill($canvas, 0, 0, imagecolorallocate($canvas, 113, 6, 37));
    imagepng($canvas, $source);

    Image::load($source)->width(480)->save($target);

    expect(file_exists($target))->toBeTrue()
        ->and(mime_content_type($target))->toBe('image/webp')
        ->and(getimagesize($target)[0])->toBe(480)
        ->and(getimagesize($target)[1])->toBe(320);

    array_map('unlink', glob("$dir/*"));
    rmdir($dir);
});
