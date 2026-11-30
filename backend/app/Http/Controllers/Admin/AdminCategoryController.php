<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class AdminCategoryController extends Controller
{
    use LogsActivity;

    public function index(Request $request): AnonymousResourceCollection{
        $query = Category::query()
            ->withCount('tours')    
            ->when($request->filled('search'), function ($builder) use ($request) {
                $search = $request->string('search')->toString();
                $builder->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($request->string('status')->toString() === 'Active', fn ($builder) => $builder->where('is_active', true))
            ->when($request->string('status')->toString() === 'Draft', fn ($builder) => $builder->where('is_active', false))
            ->orderBy('name');

        if ($request->boolean('all')) {
            $categories = $query
                ->when(! $request->filled('status'), fn ($builder) => $builder->active())
                ->get();

            return CategoryResource::collection($categories);
        }

        $categories = $query->paginate(Pagination::perPage($request));

        return CategoryResource::collection($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validatedData($request);

        $category = Category::query()->create([
            'name' => $validated['name'],
            'slug' => Category::uniqueSlug($validated['name']),
            'is_active' => ($validated['status'] ?? 'Active') === 'Active',
        ]);

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_CATEGORIES,
            ActivityLog::ACTION_CREATED,
            "Created category {$category->name}",
            $request,
            ['name' => $category->name],
            Category::class,
            $category->id,
        );

        return response()->json([
            'message' => 'Category created.',
            'data' => new CategoryResource($category->loadCount('tours')),
        ], 201);
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        $validated = $this->validatedData($request, $category);

        $category->fill([
            'name' => $validated['name'],
            'slug' => Category::uniqueSlug($validated['name'], $category->id),
        ]);

        if (array_key_exists('status', $validated)) {
            $category->is_active = $validated['status'] === 'Active';
        }

        $category->save();

        if ($category->wasChanged('name')) {
            $category->tours()->update(['category' => $category->name]);
        }

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_CATEGORIES,
            ActivityLog::ACTION_UPDATED,
            "Updated category {$category->name}",
            $request,
            ['name' => $category->name],
            Category::class,
            $category->id,
        );

        return response()->json([
            'message' => 'Category updated.',
            'data' => new CategoryResource($category->loadCount('tours')),
        ]);
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        if ($category->tours()->exists()) {
            return response()->json([
                'message' => 'This category is used by tours. Reassign or remove those tours first.',
            ], 422);
        }

        $name = $category->name;
        $categoryId = $category->id;
        $category->delete();

        $this->activityLog()->log(
            $request->user(),
            ActivityLog::MODULE_CATEGORIES,
            ActivityLog::ACTION_DELETED,
            "Deleted category {$name}",
            $request,
            ['name' => $name],
            Category::class,
            $categoryId,
        );

        return response()->json([
            'message' => 'Category deleted.',
        ]);
    }

    private function validatedData(Request $request, ?Category $category = null): array
    {
        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('categories', 'name')->ignore($category?->id),
            ],
            'status' => ['nullable', 'string', Rule::in(['Active', 'Draft'])],
        ]);
    }
}
