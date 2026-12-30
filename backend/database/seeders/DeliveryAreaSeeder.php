<?php

namespace Database\Seeders;

use App\Models\DeliveryArea;
use Illuminate\Database\Seeder;

/**
 * Demo areas, all at the default fee: the real list and prices are entered in the admin panel. Filled only while
 * the table is empty, so an edited or deleted area never comes back.
 */
class DeliveryAreaSeeder extends Seeder
{
    private const AREAS = [
        ['ar' => 'رام الله والبيرة', 'en' => 'Ramallah and al-Bireh'],
        ['ar' => 'نابلس', 'en' => 'Nablus'],
        ['ar' => 'الخليل', 'en' => 'Hebron'],
        ['ar' => 'بيت لحم', 'en' => 'Bethlehem'],
        ['ar' => 'جنين', 'en' => 'Jenin'],
        ['ar' => 'طولكرم', 'en' => 'Tulkarm'],
    ];

    public function run(): void
    {
        if (DeliveryArea::withTrashed()->exists()) {
            return;
        }

        foreach (self::AREAS as $index => $name) {
            DeliveryArea::create(['name' => $name, 'fee_agorot' => 2500, 'sort_order' => $index + 1]);
        }
    }
}
