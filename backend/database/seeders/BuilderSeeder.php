<?php

namespace Database\Seeders;

use App\Models\BoxItem;
use App\Models\CardStyle;
use App\Models\Packaging;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;

/**
 * The builder options the site shows today (frontend/src/data/builder.ts), in its order, with prices in agorot.
 * No pictures: until one is uploaded the site uses its own, found by the slug. Each list is filled only while it
 * is empty, so an edited or deleted record never comes back.
 */
class BuilderSeeder extends Seeder
{
    private const PACKAGINGS = [
        ['slug' => 'burgundy-rigid', 'name' => ['ar' => 'الصندوق العنابي', 'en' => 'The Burgundy'], 'description' => ['ar' => 'صندوق صلب بغطاء مغناطيسي وشريطة شمبانيا.', 'en' => 'Rigid box, magnetic lid, champagne ribbon.'], 'price_agorot' => 7500, 'capacity' => 8],
        ['slug' => 'cream-keepsake', 'name' => ['ar' => 'صندوق الذكرى', 'en' => 'The Keepsake'], 'description' => ['ar' => 'صندوق كريمي يُحتفظ به بعد الهدية.', 'en' => 'A cream box made to be kept long after.'], 'price_agorot' => 6000, 'capacity' => 6],
        ['slug' => 'plum-petite', 'name' => ['ar' => 'الصغير', 'en' => 'The Petite'], 'description' => ['ar' => 'حجم صغير، حضور كبير.', 'en' => 'Small in size, generous in presence.'], 'price_agorot' => 4000, 'capacity' => 4],
        ['slug' => 'linen-pouch', 'name' => ['ar' => 'حقيبة الكتان', 'en' => 'Linen Pouch'], 'description' => ['ar' => 'كتان طبيعي برباط من الحرير.', 'en' => 'Natural linen, tied with silk.'], 'price_agorot' => 3500, 'capacity' => 5],
    ];

    private const ITEMS = [
        ['slug' => 'dates', 'name' => ['ar' => 'تمور محشوة باللوز', 'en' => 'Almond-stuffed dates'], 'kind' => ['ar' => 'حلويات', 'en' => 'Sweets'], 'price_agorot' => 5800, 'slots' => 1],
        ['slug' => 'chocolate', 'name' => ['ar' => 'شوكولاتة داكنة 70%', 'en' => '70% dark chocolate'], 'kind' => ['ar' => 'حلويات', 'en' => 'Sweets'], 'price_agorot' => 4500, 'slots' => 1],
        ['slug' => 'oud', 'name' => ['ar' => 'عطر عود 10 مل', 'en' => 'Oud parfum 10ml'], 'kind' => ['ar' => 'عطور', 'en' => 'Fragrance'], 'price_agorot' => 18500, 'slots' => 1],
        ['slug' => 'candle', 'name' => ['ar' => 'شمعة العنبر', 'en' => 'Amber candle'], 'kind' => ['ar' => 'منزل', 'en' => 'Home'], 'price_agorot' => 9500, 'slots' => 1],
        ['slug' => 'scarf', 'name' => ['ar' => 'وشاح حريري', 'en' => 'Silk scarf'], 'kind' => ['ar' => 'إكسسوار', 'en' => 'Accessory'], 'price_agorot' => 22000, 'slots' => 1],
        ['slug' => 'coffee', 'name' => ['ar' => 'بن مختص', 'en' => 'Specialty coffee'], 'kind' => ['ar' => 'مشروبات', 'en' => 'Drinks'], 'price_agorot' => 6800, 'slots' => 1],
        ['slug' => 'tea', 'name' => ['ar' => 'شاي الورد', 'en' => 'Rose tea'], 'kind' => ['ar' => 'مشروبات', 'en' => 'Drinks'], 'price_agorot' => 3900, 'slots' => 1],
        ['slug' => 'notebook', 'name' => ['ar' => 'دفتر جلدي', 'en' => 'Leather notebook'], 'kind' => ['ar' => 'قرطاسية', 'en' => 'Stationery'], 'price_agorot' => 11000, 'slots' => 1],
        ['slug' => 'bracelet', 'name' => ['ar' => 'سوار لؤلؤ', 'en' => 'Pearl bracelet'], 'kind' => ['ar' => 'مجوهرات', 'en' => 'Jewelry'], 'price_agorot' => 34000, 'slots' => 1],
        ['slug' => 'salts', 'name' => ['ar' => 'أملاح استحمام', 'en' => 'Bath salts'], 'kind' => ['ar' => 'عناية', 'en' => 'Care'], 'price_agorot' => 5200, 'slots' => 1],
    ];

    /** The writing area of every card today. */
    private const TEXT_AREA = ['top' => 20, 'right' => 25, 'bottom' => 23, 'left' => 25];

    private const CARD_STYLES = [
        ['slug' => 'cream', 'name' => ['ar' => 'كريمي كلاسيكي', 'en' => 'Classic cream'], 'price_agorot' => 0, 'bg_color' => '#F6E9D8', 'ink_color' => '#710D2B', 'text_area' => self::TEXT_AREA],
        ['slug' => 'burgundy', 'name' => ['ar' => 'عنّابي بحروف ذهبية', 'en' => 'Burgundy with gold lettering'], 'price_agorot' => 1500, 'bg_color' => '#710625', 'ink_color' => '#FFE0A8', 'text_area' => self::TEXT_AREA],
        ['slug' => 'plum', 'name' => ['ar' => 'خوخي داكن', 'en' => 'Deep peach'], 'price_agorot' => 1500, 'bg_color' => '#E9B9A6', 'ink_color' => '#561124', 'text_area' => self::TEXT_AREA],
    ];

    public function run(): void
    {
        $this->fill(new Packaging, self::PACKAGINGS);
        $this->fill(new BoxItem, self::ITEMS);
        $this->fill(new CardStyle, self::CARD_STYLES);
    }

    /**
     * @param  Packaging|BoxItem|CardStyle  $model
     * @param  list<array<string, mixed>>  $rows
     */
    private function fill(Model $model, array $rows): void
    {
        if ($model::withTrashed()->exists()) {
            return;
        }

        foreach ($rows as $index => $row) {
            $model::query()->create($row + ['sort_order' => $index + 1]);
        }
    }
}
