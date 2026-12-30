<?php

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Occasion;
use App\Models\Packaging;
use App\Models\Product;

dataset('named things', [
    'ready-made boxes' => ['products', Product::class],
    'packagings' => ['packagings', Packaging::class],
    'box items' => ['box-items', BoxItem::class],
    'card styles' => ['card-styles', CardStyle::class],
    'occasions' => ['occasions', Occasion::class],
]);

/** A form valid for every kind: each reads its own fields. */
function namedBody(string $slug): array
{
    return [
        'slug' => $slug, 'name' => ['ar' => 'اسم', 'en' => 'Name'], 'description' => ['ar' => 'وصف', 'en' => 'Text'], 'price_agorot' => 1000,
        'is_visible' => true, 'is_available' => true, 'capacity' => 6, 'slots' => 1, 'bg_color' => '#FFFFFF', 'ink_color' => '#000000',
        'text_area' => ['top' => 10, 'right' => 10, 'bottom' => 10, 'left' => 10],
    ];
}

it('keeps the slug it was created with', function (string $kind, string $model) {
    $auth = signIn(adminUser());
    $record = $model::query()->firstOrFail();

    $this->withHeaders($auth)->putJson("/api/v1/admin/{$kind}/{$record->id}", namedBody('renamed'))
        ->assertUnprocessable()->assertJsonValidationErrors('slug');
    $this->withHeaders($auth)->putJson("/api/v1/admin/{$kind}/{$record->id}", namedBody($record->slug))->assertOk();

    expect($record->fresh()->slug)->toBe($record->slug);
})->with('named things');

it('never gives a deleted record\'s slug to another', function (string $kind, string $model) {
    $auth = signIn(adminUser());
    $id = $this->withHeaders($auth)->postJson("/api/v1/admin/{$kind}", namedBody('once-only'))->assertCreated()->json('data.id');
    $this->withHeaders($auth)->deleteJson("/api/v1/admin/{$kind}/{$id}")->assertNoContent();

    $this->withHeaders($auth)->postJson("/api/v1/admin/{$kind}", namedBody('once-only'))
        ->assertUnprocessable()->assertJsonValidationErrors('slug');
    $this->withHeaders($auth)->postJson("/api/v1/admin/{$kind}", namedBody('Once-Only'))->assertJsonValidationErrors('slug');
})->with('named things');
