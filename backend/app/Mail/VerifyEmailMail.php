<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class VerifyEmailMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $verifyUrl,
        public bool $isWelcome = false,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->isWelcome
                ? 'Welcome to Best In Rome Tour — verify your email'
                : 'Verify your email address',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.verify-email',
            with: [
                'user' => $this->user,
                'verifyUrl' => $this->verifyUrl,
                'isWelcome' => $this->isWelcome,
            ],
        );
    }
};
