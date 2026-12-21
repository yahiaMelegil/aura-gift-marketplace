<?php

use Illuminate\Support\Facades\DB;

it('answers ok with the database reachable', function () {
    $response = $this->getJson('/api/v1/health');

    $response->assertOk()->assertExactJson(['status' => 'ok', 'database' => 'ok']);
    expect($response->headers->get('Cache-Control'))->toContain('no-store');
});

it('runs on MySQL and on its own test database', function () {
    expect(DB::connection()->getDriverName())->toBe('mysql')
        ->and(DB::connection()->getDatabaseName())->toBe('aura_test');
});

it('keeps the framework health route too', function () {
    $this->get('/up')->assertOk();
});

it('answers unknown API paths with JSON', function () {
    $this->get('/api/v1/nothing-here')
        ->assertNotFound()
        ->assertHeader('Content-Type', 'application/json');
});
