<?php

namespace App\Mail;

use App\Models\PartnershipInquiry;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewPartnershipInquiryMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public PartnershipInquiry $inquiry) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New travel agent / affiliate inquiry — '.$this->inquiry->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.new-partnership-inquiry',
            with: ['inquiry' => $this->inquiry],
        );
    }
}
