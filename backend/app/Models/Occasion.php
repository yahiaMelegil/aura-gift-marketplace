<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Spatie\Translatable\HasTranslations;

/**
 * @property int $id
 * @property string $slug
 * @property string $name The name in the current language; use names() for both.
 * @property bool $is_visible
 * @property bool $show_on_home
 * @property int $sort_order
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property int|null $products_count
 */
class Occasion extends Model
{
    use HasTranslations, SoftDeletes;

    /** @var list<string> */
    public array $translatable = ['name'];

    protected $fillable = ['slug', 'name', 'is_visible', 'show_on_home', 'sort_order'];

    // show_on_home has its default in the database only: the first seed runs before that column exists.
    protected $attributes = ['is_visible' => true, 'sort_order' => 0];

    protected function casts(): array
    {
        return ['is_visible' => 'boolean', 'show_on_home' => 'boolean', 'sort_order' => 'integer'];
    }

    /** @return BelongsToMany<Product, $this> */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class);
    }

    /** @return array{ar: string, en: string} */
    public function names(): array
    {
        $names = $this->getTranslations('name');

        return ['ar' => $names['ar'] ?? '', 'en' => $names['en'] ?? ''];
    }
}
