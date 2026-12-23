<?php

use App\Models\AuditLog;
use App\Services\ContentVersion;
use App\Services\ImageSanitizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

beforeEach(function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);
    Storage::fake('media', ['url' => 'https://cdn.example.test/media']);
});

/** A real upload (the type is read from the content, unlike UploadedFile::fake()). */
function realUpload(string $name, string $content): UploadedFile
{
    $path = tempnam(sys_get_temp_dir(), 'test-');
    file_put_contents($path, $content);

    return new UploadedFile($path, $name, null, null, true);
}

function picture(string $format, int $width, int $height): string
{
    ob_start();
    $image = imagecreatetruecolor($width, $height);
    match ($format) {
        'png' => imagepng($image),
        'webp' => imagewebp($image),
        default => imagejpeg($image),
    };

    return (string) ob_get_clean();
}

function upload(string $collection, UploadedFile $file, ?array $headers = null)
{
    return test()->post("/api/v1/admin/settings/media/{$collection}", ['file' => $file], [...($headers ?? signIn(adminUser())), 'Accept' => 'application/json']);
}

it('needs an admin to upload or delete', function () {
    $this->postJson('/api/v1/admin/settings/media/logo')->assertUnauthorized();
    $this->deleteJson('/api/v1/admin/media/1')->assertUnauthorized();

    $staff = signIn(adminUser(['role' => 'staff']));
    upload('logo', realUpload('logo.png', picture('png', 600, 300)), $staff)->assertForbidden();
    $this->deleteJson('/api/v1/admin/media/1', [], $staff)->assertForbidden();
    expect(Media::query()->count())->toBe(0);
});

it('stores a logo, serves a 480 wide WebP copy and never the original', function () {
    $version = ContentVersion::current();

    $response = upload('logo', realUpload('my logo.png', picture('png', 960, 480)))->assertCreated()
        ->assertJsonPath('data.width', 480)->assertJsonPath('data.height', 240)->assertJsonPath('data.alt', null);

    $url = $response->json('data.url');
    expect($url)->toStartWith('https://cdn.example.test/media/')->toContain('-w480.webp')
        ->and($response->json('data.variants.0.url'))->toBe($url)
        ->and(ContentVersion::current())->toBe($version + 1)
        ->and(AuditLog::query()->where('action', 'media.uploaded')->count())->toBe(1);

    $this->getJson('/api/v1/site')->assertJsonPath('data.logo.url', $url)->assertJsonPath('data.mark_light', null);

    $media = Media::query()->sole();
    expect($media->file_name)->toMatch('/^logo-[0-9a-f]{12}\.png$/')
        ->and(getimagesize($media->getPath('w480'))['mime'])->toBe('image/webp');
});

it('takes a WebP monogram and keeps one picture per place', function () {
    $admin = signIn(adminUser());

    upload('mark_dark', realUpload('a.webp', picture('webp', 300, 340)), $admin)->assertCreated()->assertJsonPath('data.width', 256);
    upload('mark_dark', realUpload('b.png', picture('png', 512, 512)), $admin)->assertCreated();

    expect(Media::query()->count())->toBe(1);
});

it('refuses SVG, JPEG and anything that only pretends to be a picture', function (string $name, Closure $content) {
    upload('logo', realUpload($name, $content()))->assertUnprocessable()->assertJsonValidationErrorFor('file');

    expect(Media::query()->count())->toBe(0);
})->with([
    'an SVG' => ['logo.svg', fn () => '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><script>alert(1)</script></svg>'],
    'an SVG named png' => ['logo.png', fn () => '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"/>'],
    'a JPEG' => ['logo.jpg', fn () => picture('jpeg', 600, 300)],
    'PHP code named png' => ['logo.png', fn () => '<?php echo 1;'],
    'a cut off PNG' => ['logo.png', fn () => substr(picture('png', 600, 300), 0, 60)],
]);

it('refuses a picture that is too small, too large or too heavy', function (Closure $content) {
    upload('logo', realUpload('logo.png', $content()))->assertUnprocessable()->assertJsonValidationErrorFor('file');
})->with([
    'narrow' => [fn () => picture('png', 479, 300)],
    'low' => [fn () => picture('png', 600, 95)],
    'too wide' => [fn () => picture('png', 4097, 100)],
    'more than 8 MB' => [fn () => picture('png', 600, 300).str_repeat('x', 8 * 1024 * 1024)],
]);

it('answers 404 for a place that does not exist', function () {
    upload('banner', realUpload('a.png', picture('png', 600, 300)))->assertNotFound();
});

it('deletes a picture and its files', function () {
    $admin = signIn(adminUser());
    $id = upload('logo', realUpload('logo.png', picture('png', 600, 300)), $admin)->json('data.id');
    $path = Media::query()->findOrFail($id)->getPath();

    $this->deleteJson("/api/v1/admin/media/{$id}", [], $admin)->assertNoContent();

    expect(file_exists($path))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'media.deleted')->count())->toBe(1);
    $this->getJson('/api/v1/site')->assertJsonPath('data.logo', null);
    $this->deleteJson("/api/v1/admin/media/{$id}", [], $admin)->assertNotFound();
});

it('writes pictures again without EXIF, turned the way the camera meant', function () {
    // A JPEG with an EXIF block that says "rotate 90 degrees".
    $exif = "Exif\0\0MM\0*".pack('N', 8).pack('n', 1).pack('nnNnn', 0x0112, 3, 1, 6, 0).pack('N', 0);
    $jpeg = picture('jpeg', 40, 20);
    $source = tempnam(sys_get_temp_dir(), 'test-');
    file_put_contents($source, substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2));
    expect(exif_read_data($source)['Orientation'])->toBe(6);

    $clean = ImageSanitizer::reencode($source, 'image/jpeg');

    expect(file_get_contents($clean))->not->toContain('Exif')
        ->and(array_slice(getimagesize($clean), 0, 2))->toBe([20, 40]);
});

it('drops whatever was appended to a picture', function () {
    $source = tempnam(sys_get_temp_dir(), 'test-');
    file_put_contents($source, picture('png', 40, 20).'<?php secret');

    expect(file_get_contents(ImageSanitizer::reencode($source, 'image/png')))->not->toContain('secret');
});
