<?php

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use App\Services\ContentVersion;
use Database\Seeders\BuilderSeeder;

it('starts with exactly what the builder shows today', function () {
    $data = $this->getJson('/api/v1/builder')->assertOk()->json('data');

    $rows = fn (string $list, array $keys) => array_map(
        fn (array $row) => array_map(fn (string $key) => data_get($row, $key), $keys),
        $data[$list],
    );

    // frontend/src/data/builder.ts, value by value, with prices in agorot.
    expect($rows('packagings', ['slug', 'name.ar', 'name.en', 'description.ar', 'description.en', 'price_agorot', 'capacity', 'image']))->toBe([
        ['burgundy-rigid', 'الصندوق العنابي', 'The Burgundy', 'صندوق صلب بغطاء مغناطيسي وشريطة شمبانيا.', 'Rigid box, magnetic lid, champagne ribbon.', 7500, 8, null],
        ['cream-keepsake', 'صندوق الذكرى', 'The Keepsake', 'صندوق كريمي يُحتفظ به بعد الهدية.', 'A cream box made to be kept long after.', 6000, 6, null],
        ['plum-petite', 'الصغير', 'The Petite', 'حجم صغير، حضور كبير.', 'Small in size, generous in presence.', 4000, 4, null],
        ['linen-pouch', 'حقيبة الكتان', 'Linen Pouch', 'كتان طبيعي برباط من الحرير.', 'Natural linen, tied with silk.', 3500, 5, null],
    ]);
    expect($rows('items', ['slug', 'name.ar', 'name.en', 'price_agorot', 'slots', 'is_available', 'image']))->toBe([
        ['dates', 'تمور محشوة باللوز', 'Almond-stuffed dates', 5800, 1, true, null],
        ['chocolate', 'شوكولاتة داكنة 70%', '70% dark chocolate', 4500, 1, true, null],
        ['oud', 'عطر عود 10 مل', 'Oud parfum 10ml', 18500, 1, true, null],
        ['candle', 'شمعة العنبر', 'Amber candle', 9500, 1, true, null],
        ['scarf', 'وشاح حريري', 'Silk scarf', 22000, 1, true, null],
        ['coffee', 'بن مختص', 'Specialty coffee', 6800, 1, true, null],
        ['tea', 'شاي الورد', 'Rose tea', 3900, 1, true, null],
        ['notebook', 'دفتر جلدي', 'Leather notebook', 11000, 1, true, null],
        ['bracelet', 'سوار لؤلؤ', 'Pearl bracelet', 34000, 1, true, null],
        ['salts', 'أملاح استحمام', 'Bath salts', 5200, 1, true, null],
    ]);
    expect($rows('card_styles', ['slug', 'name.ar', 'name.en', 'price_agorot', 'bg_color', 'ink_color', 'paper', 'preview']))->toBe([
        ['cream', 'كريمي كلاسيكي', 'Classic cream', 0, '#F6E9D8', '#710D2B', null, null],
        ['burgundy', 'عنّابي بحروف ذهبية', 'Burgundy with gold lettering', 1500, '#710625', '#FFE0A8', null, null],
        ['plum', 'خوخي داكن', 'Deep peach', 1500, '#E9B9A6', '#561124', null, null],
    ])->and($data['card_styles'][0]['text_area'])->toEqual(['top' => 20, 'right' => 25, 'bottom' => 23, 'left' => 25]);
});

it('keeps the kinds of the pieces for the admin panel', function () {
    expect(BoxItem::query()->orderBy('sort_order')->get()->map(fn (BoxItem $item) => $item->kind['ar'])->all())
        ->toBe(['حلويات', 'حلويات', 'عطور', 'منزل', 'إكسسوار', 'مشروبات', 'مشروبات', 'قرطاسية', 'مجوهرات', 'عناية']);
});

it('hides what is hidden and marks what is unavailable', function () {
    Packaging::query()->where('slug', 'plum-petite')->update(['is_visible' => false]);
    CardStyle::query()->where('slug', 'plum')->sole()->delete();
    BoxItem::query()->where('slug', 'oud')->update(['is_available' => false]);
    BoxItem::query()->where('slug', 'tea')->update(['is_visible' => false]);

    $data = $this->getJson('/api/v1/builder')->assertOk()->json('data');

    expect($data['packagings'])->toHaveCount(3)
        ->and($data['card_styles'])->toHaveCount(2)
        ->and(array_column($data['items'], 'slug'))->toHaveCount(9)->not->toContain('tea')
        ->and(collect($data['items'])->firstWhere('slug', 'oud')['is_available'])->toBeFalse();
});

it('answers 304 until the content changes', function () {
    $etag = $this->getJson('/api/v1/builder')->assertOk()->headers->get('ETag');
    $this->getJson('/api/v1/builder', ['If-None-Match' => $etag])->assertStatus(304);

    ContentVersion::bump();

    $this->getJson('/api/v1/builder', ['If-None-Match' => $etag])->assertOk();
});

it('never brings a deleted record back, and fills an emptied list again', function () {
    Packaging::query()->where('slug', 'linen-pouch')->sole()->delete();
    CardStyle::withTrashed()->get()->each->forceDelete();

    (new BuilderSeeder)->run();

    expect(Packaging::query()->count())->toBe(3)->and(CardStyle::query()->count())->toBe(3);
});
