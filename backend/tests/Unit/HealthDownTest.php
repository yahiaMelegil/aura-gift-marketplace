<?php

use Illuminate\Support\Facades\DB;

// This test needs no database, so it runs without the refresh the feature tests do (it breaks the connection on purpose).
it('answers 503 without leaking details when the database is down', function () {
    config(['database.connections.mysql.host' => '127.0.0.1', 'database.connections.mysql.port' => 1]);
    DB::purge('mysql');

    $response = $this->getJson('/api/v1/health');

    $response->assertStatus(503)->assertExactJson(['status' => 'degraded', 'database' => 'down']);
    expect($response->getContent())->not->toContain('127.0.0.1')->not->toContain('SQLSTATE');
});
