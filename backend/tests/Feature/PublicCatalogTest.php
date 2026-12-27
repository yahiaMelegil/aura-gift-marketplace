<?php

use App\Models\CardNote;
use App\Models\Occasion;
use App\Models\Product;
use Database\Seeders\CatalogSeeder;

it('starts with the seven occasions and the six boxes the site shows', function () {
    $this->getJson('/api/v1/occasions')->assertOk()
        ->assertJsonCount(7, 'data')
        ->assertJsonPath('data.0', ['slug' => 'birthdays', 'name' => ['ar' => 'عيد ميلاد', 'en' => 'Birthdays'], 'products_count' => 2, 'show_on_home' => true])
        ->assertJsonPath('data.1.products_count', 0);

    $products = $this->getJson('/api/v1/products')->assertOk()->json('data');

    expect(array_column($products, 'slug'))->toBe(['oud-evening', 'silk-and-cacao', 'morning-ritual', 'pearl-letter', 'quiet-hours', 'the-atelier'])
        ->and(array_column($products, 'price_agorot'))->toBe([48500, 62000, 26500, 89000, 34000, 54500])
        ->and(array_column($products, 'featured_position'))->toBe([1, 2, 3, null, null, null])
        ->and($products[0]['badge'])->toBe(['ar' => 'الأكثر طلبًا', 'en' => 'Bestseller'])
        ->and($products[0]['brand'])->toBe(['ar' => 'أورا للهدايا', 'en' => 'AURA Gifts'])
        ->and($products[0]['occasions'])->toBe(['birthdays', 'graduation'])
        ->and($products[0]['images'])->toBe([])
        ->and($products[0]['contents'])->toBe([])
        ->and($products[1]['badge'])->toBeNull();
});

it('lists on the home page the five occasions the site showed before', function () {
    $occasions = $this->getJson('/api/v1/occasions')->assertOk()->json('data');

    expect(array_column(array_filter($occasions, fn (array $o) => $o['show_on_home']), 'slug'))
        ->toBe(['birthdays', 'new-baby', 'graduation', 'ramadan-eid', 'thank-you']);
});

it('sets the same values when the seeder fills an emptied catalog', function () {
    Product::withTrashed()->get()->each->forceDelete();
    CardNote::query()->delete();
    Occasion::withTrashed()->get()->each->forceDelete();

    (new CatalogSeeder)->run();

    expect(Occasion::query()->where('show_on_home', false)->orderBy('sort_order')->pluck('slug')->all())
        ->toBe(['rest-relaxation', 'corporate']);
});

it('filters by occasion and hides what is hidden', function () {
    $slugs = fn (string $query) => array_column($this->getJson('/api/v1/products'.$query)->assertOk()->json('data'), 'slug');

    expect($slugs('?occasion=thank-you'))->toBe(['silk-and-cacao', 'morning-ritual'])
        ->and($slugs('?occasion=new-baby'))->toBe([])
        ->and($slugs('?occasion=nothing'))->toBe([]);

    Product::query()->where('slug', 'morning-ritual')->update(['is_visible' => false]);
    Occasion::query()->where('slug', 'birthdays')->update(['is_visible' => false]);

    expect($slugs('?occasion=thank-you'))->toBe(['silk-and-cacao'])
        ->and($slugs('?occasion=birthdays'))->toBe([])
        ->and($slugs(''))->toHaveCount(5);
    $this->getJson('/api/v1/occasions')->assertJsonCount(6, 'data');
});

it('answers 304 until the content changes, per occasion', function () {
    $etag = $this->getJson('/api/v1/products')->assertOk()->headers->get('ETag');

    $this->getJson('/api/v1/products', ['If-None-Match' => $etag])->assertStatus(304);
    $this->getJson('/api/v1/products?occasion=corporate', ['If-None-Match' => $etag])->assertOk();

    $admin = signIn(adminUser());
    $id = Product::query()->where('slug', 'quiet-hours')->sole()->id;
    $this->patchJson("/api/v1/admin/products/{$id}/availability", ['is_available' => false], $admin)->assertOk();

    $this->getJson('/api/v1/products', ['If-None-Match' => $etag])->assertOk();
});

it('never brings a deleted record back when seeded again', function () {
    Product::query()->where('slug', 'pearl-letter')->sole()->delete();

    (new CatalogSeeder)->run();

    expect(Product::query()->count())->toBe(5)->and(Occasion::query()->count())->toBe(7);
});
