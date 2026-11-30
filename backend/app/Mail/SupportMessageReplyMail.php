<?php

namespace App\Mail;

use App\Models\AdminSetting;
use App\Models\SupportMessage;
use App\Support\AdminSettingsSupport;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SupportMessageReplyMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public SupportMessage $supportMessage) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Re: '.$this->supportMessage->subject,
        );
    }

    public function content(): Content
    {
        $setting = AdminSetting::instance();
        $general = AdminSettingsSupport::mergeSection($setting, 'general');
        $business = AdminSettingsSupport::mergeSection($setting, 'business');

        return new Content(
            view: 'emails.support-message-reply',
            with: [
                'supportMessage' => $this->supportMessage,
                'siteName' => $general['site_name'] ?? 'Tour Management',
                'businessEmail' => $business['email'] ?? null,
                'businessPhone' => $business['phone'] ?? null,
            ],
        );
    }
}
