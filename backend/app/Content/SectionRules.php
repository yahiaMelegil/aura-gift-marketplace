<?php

namespace App\Content;

/** What one section may hold (docs/backend-design.md, 1.3). */
final class SectionRules
{
    /**
     * @param  list<string>  $fields  The section's own texts.
     * @param  list<string>  $itemFields  The texts of each item; all are required.
     * @param  array<string, list<array{int, int}>>  $images  Collection => WebP sizes, the main one first.
     * @param  list<array{int, int}>  $itemImages  Empty when items have no picture.
     */
    public function __construct(
        public readonly array $fields = [],
        public readonly array $itemFields = [],
        public readonly int $minItems = 0,
        public readonly int $maxItems = 0,
        public readonly bool $reorderable = true,
        public readonly array $images = [],
        public readonly array $itemImages = [],
        public readonly bool $cropsItemImages = true,
    ) {}

    /** A fixed count: the layout is drawn for exactly this many, so none is added, removed or hidden. */
    public function isFixed(): bool
    {
        return $this->maxItems > 0 && $this->minItems === $this->maxItems;
    }
}
