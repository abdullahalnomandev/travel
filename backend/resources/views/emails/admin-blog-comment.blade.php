@component('mail::message')
# New Blog Comment

Hi {{ $admin->name }},

A new comment was posted on one of your blog posts.

@component('mail::panel')
**Blog Post:** {{ $blogPost->title ?? 'N/A' }}
**Commenter:** {{ $comment->user->name ?? 'Unknown' }}
**Email:** {{ $comment->user->email ?? 'N/A' }}
**Posted:** {{ $comment->created_at->format('F j, Y \a\t H:i') }}
@endcomponent

## Comment

> "{{ Str::limit($comment->body, 200) }}"

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminBlogCommentShow($comment->id)])
View Comment
@endcomponent

---

Best regards,
{{ config('app.name') }} Team
@endcomponent
