<?php

namespace App\Console\Commands;

use App\Mail\BlogCommentModerationMail;
use App\Mail\NewCustomerRegistrationMail;
use App\Mail\NewOrderReceivedMail;
use App\Mail\NewReviewNotificationMail;
use App\Mail\NewVendorRegistrationMail;
use App\Mail\NewsletterSubscriptionConfirmationMail;
use App\Mail\PaymentRefundConfirmationMail;
use App\Mail\VendorVerificationApprovedMail;
use App\Mail\VendorVerificationRejectedMail;
use App\Mail\WelcomeMail;
use App\Mail\WithdrawalApprovedMail;
use App\Mail\WithdrawalRejectedMail;
use App\Models\BlogComment;
use App\Models\BlogPost;
use App\Models\Order;
use App\Models\Tour;
use App\Models\TourReview;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\Wallet;
use App\Models\Withdrawal;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendAllTestEmails extends Command
{
    protected $signature = 'email:test-all {--email=test@example.com}';

    protected $description = 'Send one test email for each remaining markdown mail class';

    public function handle(): int
    {
        $to = $this->option('email');

        $user = new User(['name' => 'Test Customer', 'email' => $to, 'role' => 'user']);
        $user->id = 1;

        $order = new Order([
            'order_number' => 'TEST-2024-010', 'customer_name' => 'Test Customer',
            'tour_title' => 'Trastevere Food Tour', 'tour_date' => now()->addDays(10),
            'tour_time' => '18:00', 'guest_count' => 2, 'total_amount' => 18000, 'currency' => 'EUR',
        ]);
        $order->id = 10;
        $order->setRawAttributes(array_merge($order->getAttributes(), ['status' => 'confirmed', 'previous_status' => 'pending']), true);

        $admin = new User(['name' => 'Admin User', 'email' => $to, 'role' => 'admin']);
        $admin->id = 2;
        $blogPost = new BlogPost(['title' => '10 Hidden Gems in Rome']);
        $blogPost->id = 5;
        $commenter = new User(['name' => 'Reader Bob', 'email' => 'bob@example.com', 'role' => 'user']);
        $commenter->id = 9;
        $comment = new BlogComment(['body' => 'Great article, very helpful!']);
        $comment->id = 44;
        $comment->setRawAttributes(array_merge($comment->getAttributes(), ['created_at' => now()]), true);
        $comment->setRelation('user', $commenter);
        $this->send('BlogCommentModerationMail', fn () => new BlogCommentModerationMail($admin, $comment, $blogPost), $to);

        $customer = new User(['name' => 'New Customer', 'email' => $to, 'role' => 'user', 'phone' => '+39 333 9998877']);
        $customer->id = 3;
        $customer->setRawAttributes(array_merge($customer->getAttributes(), ['created_at' => now(), 'status' => 'active']), true);
        $this->send('NewCustomerRegistrationMail', fn () => new NewCustomerRegistrationMail($admin, $customer), $to);

        $vendor = new User(['name' => 'Test Vendor', 'email' => $to, 'role' => 'vendor', 'phone' => '+39 06 5556677']);
        $vendor->id = 4;
        $vendor->setRawAttributes(array_merge($vendor->getAttributes(), ['created_at' => now(), 'commission_percent' => 20]), true);
        $this->send('NewOrderReceivedMail', fn () => new NewOrderReceivedMail($order, $vendor), $to);

        $tour = new Tour(['title' => 'Trastevere Food Tour']);
        $tour->id = 20;
        $review = new TourReview(['customer_name' => 'Happy Customer', 'rating' => 5, 'comment' => 'Amazing experience, our guide was fantastic!']);
        $review->id = 30;
        $review->setRawAttributes(array_merge($review->getAttributes(), ['created_at' => now()]), true);
        $review->setRelation('tour', $tour);
        $this->send('NewReviewNotificationMail', fn () => new NewReviewNotificationMail($review, $vendor, 4.8, 23), $to);

        $this->send('NewVendorRegistrationMail', fn () => new NewVendorRegistrationMail($admin, $vendor), $to);

        $subscriber = new \stdClass();
        $subscriber->email = $to;
        $subscriber->name = 'Subscriber Sam';
        $this->send('NewsletterSubscriptionConfirmationMail', fn () => new NewsletterSubscriptionConfirmationMail($subscriber), $to);

        $this->send('PaymentRefundConfirmationMail', fn () => new PaymentRefundConfirmationMail($order, 18000, 'original payment method'), $to);

        $profile = new VendorProfile(['business_name' => 'Rome Adventures Co.']);
        $profile->id = 6;
        $this->send('VendorVerificationApprovedMail', fn () => new VendorVerificationApprovedMail($vendor, $profile, 18), $to);
        $this->send('VendorVerificationRejectedMail', fn () => new VendorVerificationRejectedMail($vendor, $profile, 'Business license document was unclear, please resubmit.'), $to);

        $this->send('WelcomeMail', fn () => new WelcomeMail($user), $to);

        $wallet = new Wallet(['bank_account' => '1234567890123456']);
        $withdrawal = new Withdrawal([
            'withdrawal_number' => 'WD-2024-001', 'gross_amount' => 50000, 'net_amount' => 48000,
            'currency' => 'EUR', 'admin_note' => 'Processed via bank transfer',
        ]);
        $withdrawal->id = 7;
        $withdrawal->setRawAttributes(array_merge($withdrawal->getAttributes(), ['created_at' => now()]), true);
        $withdrawal->setRelation('wallet', $wallet);
        $this->send('WithdrawalApprovedMail', fn () => new WithdrawalApprovedMail($withdrawal, $vendor), $to);
        $this->send('WithdrawalRejectedMail', fn () => new WithdrawalRejectedMail($withdrawal, $vendor), $to);

        $this->info('ALL DONE');

        return self::SUCCESS;
    }

    private function send(string $label, \Closure $make, string $to): void
    {
        try {
            Mail::to($to)->send($make());
            $this->line("✅ sent {$label}");
        } catch (\Throwable $e) {
            $this->error("❌ {$label}: ".$e->getMessage());
        }
    }
}
