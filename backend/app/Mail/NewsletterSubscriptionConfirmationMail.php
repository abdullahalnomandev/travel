<?php
namespace App\Mail;
use Illuminate\Mail\Mailable;

class NewsletterSubscriptionConfirmationMail extends Mailable
{
    public function __construct(private mixed $subscriber) {}
    public function build()
    {
        return $this->markdown('emails.customer-newsletter-confirmation')
                    ->subject('Newsletter Subscription Confirmed')
                    ->with(['subscriber' => $this->subscriber]);
    }
}
