<?php

namespace App\Mail;

use App\Models\SupportMessage;
use App\Support\FrontendUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewSupportMessageMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public SupportMessage $supportMessage) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New support message — '.$this->supportMessage->subject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.new-support-message',
            with: [
                'supportMessage' => $this->supportMessage,
                'adminMessagesUrl' => FrontendUrl::base().'/admin/messages',
            ],
        );
    }
}
