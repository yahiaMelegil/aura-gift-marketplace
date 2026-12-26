<?php

namespace Database\Seeders;

use App\Models\Occasion;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

/**
 * The occasions the owner chose and the ready-made boxes the site shows today (frontend/src/data/catalog.ts), each
 * linked to the occasions that match its old category. No pictures: until one is uploaded the site uses its own.
 * It fills an empty catalog only, so an edited or deleted record never comes back.
 */
class CatalogSeeder extends Seeder
{
    /** @var array<string, array{ar: string, en: string}> */
    private const OCCASIONS = [
        'birthdays' => ['ar' => 'عيد ميلاد', 'en' => 'Birthdays'],
        'new-baby' => ['ar' => 'مولود جديد', 'en' => 'New baby'],
        'graduation' => ['ar' => 'تخرج', 'en' => 'Graduation'],
        'ramadan-eid' => ['ar' => 'رمضان والعيد', 'en' => 'Ramadan & Eid'],
        'thank-you' => ['ar' => 'شكر', 'en' => 'Thank you'],
        'rest-relaxation' => ['ar' => 'راحة واسترخاء', 'en' => 'Rest & relaxation'],
        'corporate' => ['ar' => 'الشركات', 'en' => 'Corporate'],
    ];

    /** Kept off the home page's list. */
    private const NOT_ON_HOME = ['rest-relaxation', 'corporate'];

    /** The same badge on every box, as on the site. */
    private const BRAND = ['ar' => 'أورا للهدايا', 'en' => 'AURA Gifts'];

    /** In catalog order; the first three are the featured ones on the home page. */
    private const PRODUCTS = [
        [
            'slug' => 'oud-evening',
            'name' => ['ar' => 'مساء العود', 'en' => 'Oud Evening'],
            'description' => ['ar' => 'تمور محشوة، عطر عود وشمعة عنبر.', 'en' => 'Stuffed dates, oud fragrance and an amber candle.'],
            'price' => 485,
            'badge' => ['ar' => 'الأكثر طلبًا', 'en' => 'Bestseller'],
            'occasions' => ['birthdays', 'graduation'],
        ],
        [
            'slug' => 'silk-and-cacao',
            'name' => ['ar' => 'حرير وكاكاو', 'en' => 'Silk & Cacao'],
            'description' => ['ar' => 'شوكولاتة يدوية ووشاح حريري.', 'en' => 'Handmade chocolates and a silk scarf.'],
            'price' => 620,
            'badge' => null,
            'occasions' => ['thank-you'],
        ],
        [
            'slug' => 'morning-ritual',
            'name' => ['ar' => 'طقس الصباح', 'en' => 'Morning Ritual'],
            'description' => ['ar' => 'كوب خزفي وبن مختص وملعقة نحاسية.', 'en' => 'Ceramic mug, specialty coffee and a copper spoon.'],
            'price' => 265,
            'badge' => ['ar' => 'جديد', 'en' => 'New'],
            'occasions' => ['thank-you'],
        ],
        [
            'slug' => 'pearl-letter',
            'name' => ['ar' => 'رسالة لؤلؤ', 'en' => 'Pearl Letter'],
            'description' => ['ar' => 'ورد أبيض وسوار لؤلؤ وبطاقة.', 'en' => 'White roses, a pearl bracelet and a card.'],
            'price' => 890,
            'badge' => null,
            'occasions' => ['birthdays', 'graduation'],
        ],
        [
            'slug' => 'quiet-hours',
            'name' => ['ar' => 'ساعات هادئة', 'en' => 'Quiet Hours'],
            'description' => ['ar' => 'شمعة وأملاح استحمام وشاي أعشاب.', 'en' => 'Candle, bath salts and herbal tea.'],
            'price' => 340,
            'badge' => null,
            'occasions' => ['rest-relaxation'],
        ],
        [
            'slug' => 'the-atelier',
            'name' => ['ar' => 'صندوق المشغل', 'en' => 'Atelier Box'],
            'description' => ['ar' => 'تشكيلة موسمية يختارها فريق أورا.', 'en' => 'A seasonal selection curated by Aura.'],
            'price' => 545,
            'badge' => ['ar' => 'إصدار محدود', 'en' => 'Limited edition'],
            'occasions' => ['corporate'],
        ],
    ];

    public function run(): void
    {
        if (Occasion::withTrashed()->exists() || Product::withTrashed()->exists()) {
            return;
        }

        $ids = [];
        // The migration that first runs this comes before the column; the one that adds it sets the same values.
        $onHome = Schema::hasColumn('occasions', 'show_on_home');

        foreach (array_keys(self::OCCASIONS) as $index => $slug) {
            $ids[$slug] = Occasion::query()->create([
                'slug' => $slug,
                'name' => self::OCCASIONS[$slug],
                'sort_order' => $index + 1,
                ...($onHome ? ['show_on_home' => ! in_array($slug, self::NOT_ON_HOME, true)] : []),
            ])->getKey();
        }

        foreach (self::PRODUCTS as $index => $row) {
            $product = Product::query()->create([
                'slug' => $row['slug'],
                'name' => $row['name'],
                'description' => $row['description'],
                'price_agorot' => $row['price'] * 100,
                'badge' => $row['badge'],
                'brand' => self::BRAND,
                'featured_position' => $index < 3 ? $index + 1 : null,
                'sort_order' => $index + 1,
            ]);
            $product->occasions()->attach(array_map(fn (string $slug) => $ids[$slug], $row['occasions']));
        }
    }
}
