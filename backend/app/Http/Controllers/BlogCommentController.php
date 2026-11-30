<?php

namespace App\Http\Controllers;

use App\Http\Resources\BlogCommentResource;
use App\Mail\BlogCommentModerationMail;
use App\Models\BlogComment;
use App\Models\BlogPost;
use App\Models\User;
use App\Services\EmailNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;

class BlogCommentController extends Controller
{
    public function __construct(private readonly EmailNotificationService $emailNotification) {}

    public function index(string $slug): AnonymousResourceCollection|JsonResponse
    {
        $post = BlogPost::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $post) {
            return response()->json(['message' => 'Blog post not found.'], 404);
        }

        $comments = $this->flatCommentThreadsForPost($post);

        return BlogCommentResource::collection($comments);
    }

    /**
     * Top-level comments with a single flat list of replies (no nested threads).
     *
     * @return Collection<int, BlogComment>
     */
    private function flatCommentThreadsForPost(BlogPost $post): Collection
    {
        $all = $post->comments()
            ->with('user:id,name,email')
            ->orderBy('created_at')
            ->get();

        if ($all->isEmpty()) {
            return collect();
        }

        $byId = $all->keyBy('id');

        $threadRootId = function (BlogComment $comment) use ($byId): int {
            $current = $comment;
            while ($current->parent_id !== null && $byId->has($current->parent_id)) {
                $current = $byId->get($current->parent_id);
            }

            return $current->id;
        };

        $roots = $all->whereNull('parent_id')->values();

        $repliesByRoot = $all
            ->whereNotNull('parent_id')
            ->groupBy(fn (BlogComment $comment) => $threadRootId($comment));

        foreach ($roots as $root) {
            $replies = ($repliesByRoot->get($root->id) ?? collect())
                ->sortBy('created_at')
                ->values();
            $root->setRelation('replies', $replies);
        }

        return $roots->sortByDesc('created_at')->values();
    }

    public function store(Request $request, string $slug): BlogCommentResource|JsonResponse
    {
        $post = BlogPost::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $post) {
            return response()->json(['message' => 'Blog post not found.'], 404);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:2000'],
            'parent_id' => ['nullable', 'integer', 'exists:blog_comments,id'],
        ]);

        $parentId = $validated['parent_id'] ?? null;
        if ($parentId !== null) {
            $parent = BlogComment::query()
                ->where('id', $parentId)
                ->where('blog_post_id', $post->id)
                ->first();

            if (! $parent) {
                return response()->json(['message' => 'Invalid comment to reply to.'], 422);
            }

            // One reply level: always attach to the top-level comment in the thread.
            while ($parent->parent_id !== null) {
                $parent = BlogComment::query()
                    ->where('id', $parent->parent_id)
                    ->where('blog_post_id', $post->id)
                    ->first();

                if (! $parent) {
                    return response()->json(['message' => 'Invalid comment to reply to.'], 422);
                }
            }

            $parentId = $parent->id;
        }

        $comment = $post->comments()->create([
            'user_id' => $request->user()->id,
            'parent_id' => $parentId,
            'body' => $validated['body'],
            'is_admin_reply' => false,
        ]);

        $comment->load('user:id,name,email');

        // Send blog comment moderation notification to admins
        if ($this->emailNotification->shouldSendBlogCommentModerationEmail()) {
            $admins = User::where('role', 'manager')->where('status', 'Active')->get();
            foreach ($admins as $admin) {
                Mail::to($admin->email)->send(new BlogCommentModerationMail($admin, $comment, $post));
            }
        }

        return (new BlogCommentResource($comment))
            ->additional(['message' => 'Comment posted successfully.']);
    }
}
