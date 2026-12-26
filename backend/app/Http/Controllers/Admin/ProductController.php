<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReorderRequest;
use App\Http\Requests\SaveProductRequest;
use App\Http\Requests\UploadProductImageRequest;
use App\Http\Resources\AdminProductResource;
use App\Models\Product;
use App\Services\Audit;
use App\Services\ContentVersion;
use App\Services\ProductImages;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

class ProductController extends Controller
{
    use ListsRecords;

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Product::class);

        $query = Product::query()->with(['occasions', 'media']);
        $this->searchByName($query, $request);

        if ($request->filled('occasion_id')) {
            $query->whereHas('occasions', fn (Builder $q) => $q->whereKey((int) $request->query('occasion_id')));
        }

        foreach (['is_visible', 'is_available'] as $flag) {
            if ($request->filled($flag)) {
                $query->where($flag, $request->boolean($flag));
            }
        }

        return $this->paginated($query, $request, AdminProductResource::class);
    }

    public function show(Product $product): JsonResponse
    {
        Gate::authorize('view', $product);

        return $this->respond($product);
    }

    public function store(SaveProductRequest $request): JsonResponse
    {
        $product = DB::transaction(function () use ($request): Product {
            $product = new Product($request->attributesToSave());
            $product->sort_order = (int) Product::query()->lockForUpdate()->max('sort_order') + 1;
            $product->save();
            $product->occasions()->sync($request->occasionIds() ?? []);

            ContentVersion::bump();
            Audit::record('product.created', $product, $this->snapshot($product));

            return $product;
        });

        return $this->respond($product, 201);
    }

    public function update(SaveProductRequest $request, Product $product): JsonResponse
    {
        abort_if($request->isStale($product), 409);

        DB::transaction(function () use ($request, $product): void {
            $before = $this->snapshot($product);
            $product->fill($request->attributesToSave());
            $this->keepFeaturedVisible($product);

            $ids = $request->occasionIds();
            $linked = $ids !== null && array_filter($product->occasions()->sync($ids)) !== [];

            $this->saveIfChanged($product, 'product.updated', $before, $linked);
        });

        return $this->respond($product);
    }

    public function visibility(Request $request, Product $product): JsonResponse
    {
        Gate::authorize('update', $product);
        $data = $request->validate(['is_visible' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $product): void {
            $before = $this->snapshot($product);
            $product->is_visible = (bool) $data['is_visible'];
            $this->keepFeaturedVisible($product);
            $this->saveIfChanged($product, 'product.visibility', $before);
        });

        return $this->respond($product);
    }

    public function availability(Request $request, Product $product): JsonResponse
    {
        Gate::authorize('setAvailability', $product);
        $data = $request->validate(['is_available' => ['required', 'boolean']]);

        DB::transaction(function () use ($data, $product): void {
            $before = $this->snapshot($product);
            $product->is_available = (bool) $data['is_available'];
            $this->saveIfChanged($product, 'product.availability', $before);
        });

        return $this->respond($product);
    }

    public function reorder(ReorderRequest $request): Response
    {
        Gate::authorize('update', Product::class);

        DB::transaction(function () use ($request): void {
            if ($this->applyOrder(Product::query(), $request->ids())) {
                ContentVersion::bump();
                Audit::record('product.reordered', null, ['ids' => $request->ids()]);
            }
        });

        return response()->noContent();
    }

    /** The home page has exactly three places: all three are chosen at once, in order. */
    public function featured(Request $request): Response
    {
        Gate::authorize('update', Product::class);
        $data = $request->validate([
            'ids' => ['required', 'array', 'size:3'],
            'ids.*' => ['integer', 'distinct'],
        ]);
        $ids = array_values(array_map('intval', $data['ids']));

        DB::transaction(function () use ($ids): void {
            // Locked as a whole, so two admins choosing at once are taken one after the other.
            $products = Product::query()->lockForUpdate()->get()->keyBy('id');

            foreach ($ids as $id) {
                if (! ($products[$id] ?? null)?->is_visible) {
                    throw ValidationException::withMessages(['ids' => __('admin.fields.featured_visible')]);
                }
            }

            $before = $products->whereNotNull('featured_position')->sortBy('featured_position')->modelKeys();

            if ($before === $ids) {
                return;
            }

            // Empty first: a place is unique. A deleted box never holds one (it cannot be deleted while featured).
            Product::query()->whereNotNull('featured_position')->update(['featured_position' => null]);

            foreach ($ids as $index => $id) {
                Product::query()->whereKey($id)->update(['featured_position' => $index + 1]);
            }

            ContentVersion::bump();
            Audit::record('product.featured', null, ['from' => $before, 'to' => $ids]);
        });

        return response()->noContent();
    }

    public function destroy(Product $product): Response
    {
        Gate::authorize('delete', $product);
        // Choose another featured box first.
        abort_if($product->featured_position !== null, 409);

        DB::transaction(function () use ($product): void {
            $details = $this->snapshot($product);
            // A soft delete: the pictures stay for old orders.
            $product->delete();

            ContentVersion::bump();
            Audit::record('product.deleted', $product, $details);
        });

        return response()->noContent();
    }

    public function upload(UploadProductImageRequest $request, Product $product): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $media = ProductImages::store($product, $file, $request->alt());

        ContentVersion::bump();
        Audit::record('media.uploaded', $media, ['collection' => $media->collection_name, 'file' => $media->file_name, 'product' => $product->id]);

        return new JsonResponse(['data' => ProductImages::describe($media)], 201);
    }

    public function reorderMedia(ReorderRequest $request, Product $product): Response
    {
        Gate::authorize('update', $product);
        $ids = $request->ids();
        $current = $product->getMedia(ProductImages::GALLERY)->modelKeys();

        if (count($ids) !== count($current) || array_diff($current, $ids) !== []) {
            throw ValidationException::withMessages(['ids' => __('admin.fields.reorder_all')]);
        }

        if ($ids !== $current) {
            DB::transaction(function () use ($ids, $product): void {
                Media::setNewOrder($ids);
                ContentVersion::bump();
                Audit::record('media.reordered', $product, ['ids' => $ids]);
            });
        }

        return response()->noContent();
    }

    /** A hidden box cannot hold one of the three places: the home page would show two. */
    private function keepFeaturedVisible(Product $product): void
    {
        if (! $product->is_visible && $product->featured_position !== null) {
            throw ValidationException::withMessages(['is_visible' => __('admin.fields.featured_hidden')]);
        }
    }

    /**
     * @param  array<string, mixed>  $before
     */
    private function saveIfChanged(Product $product, string $action, array $before, bool $linked = false): void
    {
        $product->load('occasions');
        $after = $this->snapshot($product);

        if (! $linked && $after == $before) {
            return;
        }

        // A change of links alone also moves updated_at, so an older open form is refused.
        $product->isDirty() ? $product->save() : $product->touch();
        ContentVersion::bump();
        Audit::record($action, $product, ['from' => $before, 'to' => $after]);
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(Product $product): array
    {
        return [
            'slug' => $product->slug,
            'name' => $product->texts('name'),
            'description' => $product->texts('description'),
            'price_agorot' => $product->price_agorot,
            'badge' => $product->badge,
            'brand' => $product->brand,
            'contents' => $product->contents ?? [],
            'is_available' => $product->is_available,
            'is_visible' => $product->is_visible,
            'occasion_ids' => $product->occasions->modelKeys(),
        ];
    }

    private function respond(Product $product, int $status = 200): JsonResponse
    {
        $product->load(['occasions', 'media']);

        return new JsonResponse(['data' => (new AdminProductResource($product))->resolve()], $status);
    }
}
