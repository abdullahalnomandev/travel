<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\BlogCommentResource;
use App\Models\BlogComment;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminBlogCommentController extends Controller{
    public function index(Request $request): AnonymousResourceCollection{
        $comments = BlogComment::query()
            ->whereNull('parent_id')
            ->with([
                'user:id,name,email',
                'post:id,title,slug',
                'replies' => fn ($query) => $query->with('user:id,name,email')->oldest(),
            ])
            ->when($request->filled('blog_post_id'), function ($query) use ($request) {
                $query->where('blog_post_id', $request->integer('blog_post_id'));
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function ($builder) use ($search) {
                    $builder->where('body', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($userQuery) => $userQuery
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->latest()
            ->paginate(Pagination::perPage($request));

        return BlogCommentResource::collection($comments);
    }

    public function reply(Request $request, BlogComment $comment): JsonResponse
    {
        if ($comment->parent_id !== null) {
            return response()->json(['message' => 'You can only reply to top-level comments.'], 422);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:2000'],
        ]);

        $reply = BlogComment::create([
            'blog_post_id' => $comment->blog_post_id,
            'user_id' => $request->user()->id,
            'parent_id' => $comment->id,
            'body' => $validated['body'],
            'is_admin_reply' => true,
        ]);

        $reply->load('user:id,name,email');

        return response()->json([
            'message' => 'Reply posted successfully.',
            'comment' => new BlogCommentResource($reply),
        ], 201);
    }

    public function destroy(BlogComment $comment): JsonResponse
    {
        $comment->delete();

        return response()->json([
            'message' => 'Comment deleted successfully.',
        ]);
    }
}
