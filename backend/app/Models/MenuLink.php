<?php

namespace App\Models;

use App\Enums\MenuLocation;
use App\Enums\RouteKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Spatie\Translatable\HasTranslations;

/**
 * @property int $id
 * @property MenuLocation $location
 * @property RouteKey $route_key
 * @property string $label The label in the current language; use getTranslations('label') for both.
 * @property bool $is_visible
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class MenuLink extends Model
{
    use HasTranslations;

    /** @var list<string> */
    public array $translatable = ['label'];

    protected $fillable = ['location', 'route_key', 'label', 'is_visible', 'sort_order'];

    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['location' => MenuLocation::class, 'route_key' => RouteKey::class, 'is_visible' => 'boolean', 'sort_order' => 'integer'];
    }

    /**
     * Both languages, always with both keys.
     *
     * @return array{ar: string, en: string}
     */
    public function labels(): array
    {
        $labels = $this->getTranslations('label');

        return ['ar' => $labels['ar'] ?? '', 'en' => $labels['en'] ?? ''];
    }
}
