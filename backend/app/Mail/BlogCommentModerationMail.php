<?php
namespace App\Mail;
use App\Models\User;
use App\Models\BlogPost;
use App\Models\BlogComment;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class BlogCommentModerationMail extends Mailable
{
    use SerializesModels;
    public function __construct(
        private User $admin,
        private BlogComment $comment,
        private BlogPost $blogPost,
    ) {}
    public function build()
    {
        return $this->markdown('emails.admin-blog-comment')
                    ->subject('Blog Comment Moderation - ' . $this->blogPost->title)
                    ->with([
                        'admin' => $this->admin,
                        'comment' => $this->comment,
                        'blogPost' => $this->blogPost,
                    ]);
    }
}
