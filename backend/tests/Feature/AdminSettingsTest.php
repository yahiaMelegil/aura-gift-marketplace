<?php

use App\Models\AuditLog;
use App\Services\ContentVersion;

function settingsBody(array $changes = []): array
{
    return [
        'platform_name' => ['ar' => 'أورا', 'en' => 'AURA'],
        'footer_lead' => ['ar' => 'صناديق هدايا تُصمَّم بعناية وتصل جاهزة للإهداء.', 'en' => 'Gift boxes designed with care and ready to give.'],
        'phone' => '',
        'email' => '',
        'instagram' => '',
        'whatsapp' => '',
        'free_delivery_threshold_agorot' => 50000,
        'default_delivery_fee_agorot' => 2500,
        'order_notification_phone' => '',
        ...$changes,
    ];
}

it('needs a sign-in', function () {
    $this->getJson('/api/v1/admin/settings')->assertUnauthorized();
    $this->putJson('/api/v1/admin/settings', settingsBody())->assertUnauthorized();
});

it('is for admins only', function () {
    $staff = signIn(adminUser(['role' => 'staff']));

    $this->getJson('/api/v1/admin/settings', $staff)->assertForbidden();
    $this->putJson('/api/v1/admin/settings', [], $staff)->assertForbidden();
});

it('reads every setting with the pictures', function () {
    $this->getJson('/api/v1/admin/settings', signIn(adminUser()))->assertOk()
        ->assertJsonPath('data.default_delivery_fee_agorot', 2500)
        ->assertJsonPath('data.order_notification_phone', '')
        ->assertJsonPath('data.logo', null)
        ->assertJsonMissingPath('data.content_version');
});

it('saves changes, shows them publicly, bumps the version once and audits them', function () {
    $admin = adminUser();
    $version = ContentVersion::current();

    $this->putJson('/api/v1/admin/settings', settingsBody([
        'phone' => '+970 59 000 0000', 'instagram' => '@aura.example', 'free_delivery_threshold_agorot' => 60000,
        'default_delivery_fee_agorot' => 3000,
        'order_notification_phone' => '0599111111',
    ]), signIn($admin))->assertOk()->assertJsonPath('data.instagram', '@aura.example');

    $public = $this->getJson('/api/v1/settings')
        ->assertJsonPath('data.phone', '+970 59 000 0000')
        ->assertJsonPath('data.free_delivery_threshold_agorot', 60000)
        ->assertJsonMissingPath('data.default_delivery_fee_agorot');
    expect($public->getContent())->not->toContain('0599111111')
        ->and(ContentVersion::current())->toBe($version + 1);

    $entry = AuditLog::query()->where('action', 'settings.updated')->sole();
    expect($entry->user_id)->toBe($admin->id)
        ->and(array_keys($entry->changes))->toEqualCanonicalizing(['phone', 'instagram', 'free_delivery_threshold_agorot', 'default_delivery_fee_agorot', 'order_notification_phone'])
        ->and($entry->changes['free_delivery_threshold_agorot'])->toEqual(['from' => 50000, 'to' => 60000]);
});

it('does nothing when nothing changed', function () {
    $version = ContentVersion::current();

    $this->putJson('/api/v1/admin/settings', settingsBody(), signIn(adminUser()))->assertOk();

    expect(ContentVersion::current())->toBe($version)
        ->and(AuditLog::query()->where('action', 'settings.updated')->count())->toBe(0);
});

it('refuses bad values and says which field', function (array $change, string $field) {
    $this->putJson('/api/v1/admin/settings', settingsBody($change), signIn(adminUser()))
        ->assertUnprocessable()->assertJsonValidationErrorFor($field);
})->with([
    'a missing language' => [['platform_name' => ['ar' => 'أورا', 'en' => '']], 'platform_name.en'],
    'a third language' => [['footer_lead' => ['ar' => 'أ', 'en' => 'a', 'fr' => 'b']], 'footer_lead'],
    'a bad email' => [['email' => 'nope'], 'email'],
    'a link instead of a handle' => [['instagram' => 'https://evil.example.test'], 'instagram'],
    'letters in a phone' => [['whatsapp' => 'call me'], 'whatsapp'],
    'a negative amount' => [['default_delivery_fee_agorot' => -1], 'default_delivery_fee_agorot'],
    'a fraction of an agora' => [['free_delivery_threshold_agorot' => 10.5], 'free_delivery_threshold_agorot'],
]);
