<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Spatie\Translatable\HasTranslations;

/**
 * @property int $id
 * @property string $name The name in the current language; use texts() for both.
 * @property int $fee_agorot
 * @property bool $is_active
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class DeliveryArea extends Model
{
    use HasTranslations, SoftDeletes;

    /** @var list<string> */
    public array $translatable = ['name'];

    protected $fillable = ['name', 'fee_agorot', 'is_active', 'sort_order'];

    protected $attributes = ['is_active' => true, 'sort_order' => 0];

    /** @return array{ar: string, en: string} */
    public function texts(): array
    {
        $texts = $this->getTranslations('name');

        return ['ar' => $texts['ar'] ?? '', 'en' => $texts['en'] ?? ''];
    }

    protected function casts(): array
    {
        return ['fee_agorot' => 'integer', 'is_active' => 'boolean', 'sort_order' => 'integer'];
    }
}
