<?php

use Illuminate\Support\Facades\Storage;

// The addresses are settings, so a new domain later is a change of environment only.

it('allows only the origins named in the environment', function () {
    config(['cors.allowed_origins' => ['https://front.example.test'], 'cors.allowed_origins_patterns' => ['#^https://aura-[a-z0-9-]+\.preview\.test$#']]);

    $allowed = $this->withHeaders(['Origin' => 'https://front.example.test', 'Access-Control-Request-Method' => 'GET'])
        ->options('/api/v1/health');
    $preview = $this->withHeaders(['Origin' => 'https://aura-pr-12.preview.test', 'Access-Control-Request-Method' => 'GET'])
        ->options('/api/v1/health');
    $other = $this->withHeaders(['Origin' => 'https://evil.example.test', 'Access-Control-Request-Method' => 'GET'])
        ->options('/api/v1/health');

    expect($allowed->headers->get('Access-Control-Allow-Origin'))->toBe('https://front.example.test')
        ->and($preview->headers->get('Access-Control-Allow-Origin'))->toBe('https://aura-pr-12.preview.test')
        ->and($other->headers->get('Access-Control-Allow-Origin'))->toBeNull();
});

it('allows nobody when the lists are empty', function () {
    config(['cors.allowed_origins' => [], 'cors.allowed_origins_patterns' => []]);

    $this->withHeaders(['Origin' => 'https://front.example.test', 'Access-Control-Request-Method' => 'GET'])
        ->options('/api/v1/health')
        ->assertHeaderMissing('Access-Control-Allow-Origin');
});

it('only allows the headers the frontend sends', function () {
    expect(config('cors.allowed_headers'))->toContain('Authorization', 'Idempotency-Key')->not->toContain('*')
        ->and(config('cors.supports_credentials'))->toBeFalse();
});

it('builds picture addresses from MEDIA_BASE_URL, keeping only relative paths', function () {
    config(['filesystems.disks.media.url' => 'https://cdn.example.test/media']);

    expect(Storage::disk('media')->url('12/hero-720.webp'))->toBe('https://cdn.example.test/media/12/hero-720.webp');
});

it('expires admin tokens after the configured minutes, 8 hours by default', function () {
    expect(config('sanctum.expiration'))->toBe(480);
});
