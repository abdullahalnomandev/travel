<?php

namespace App\Console\Commands;

use App\Mail\WelcomeMail;
use App\Mail\OrderConfirmedMail;
use App\Mail\NewsletterSubscriptionConfirmationMail;
use App\Mail\BlogCommentModerationMail;
use App\Models\User;
use App\Models\Order;
use App\Models\BlogPost;
use App\Models\BlogComment;
use App\Models\NewsletterSubscriber;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class TestEmailNotifications extends Command
{
    protected $signature = 'email:test {--email=test@mailhog.local}';
    protected $description = 'Test email notification system with sample data';

    public function handle()
    {
        $email = $this->option('email');
        
        $this->info('🧪 Testing Email Notification System');
        $this->info('Target Email: ' . $email);
        $this->newLine();
        
        $testCount = 0;

        // Test 1: Welcome Email
        $this->info('1️⃣  Testing Welcome Email...');
        try {
            $user = new User([
                'id' => 999,
                'name' => 'Test Customer',
                'email' => $email,
                'role' => 'user',
            ]);
            Mail::to($email)->send(new WelcomeMail($user));
            $this->line('   ✅ Welcome email sent');
            $testCount++;
        } catch (\Exception $e) {
            $this->error('   ❌ Failed: ' . $e->getMessage());
        }

        // Test 2: Order Confirmed Email  
        $this->info('2️⃣  Testing Order Confirmed Email...');
        try {
            $order = new Order([
                'id' => 999,
                'order_number' => 'TEST-2024-001',
                'customer_name' => 'Test Customer',
                'customer_email' => $email,
                'tour_title' => 'Colosseum & Roman Forum Tour',
                'tour_date' => now()->addDays(7),
                'tour_time' => '10:00 AM',
                'guest_count' => 2,
                'total_amount' => 29900,
                'currency' => 'EUR',
            ]);
            Mail::to($email)->send(new OrderConfirmedMail($order));
            $this->line('   ✅ Order confirmation email sent');
            $testCount++;
        } catch (\Exception $e) {
            $this->error('   ❌ Failed: ' . $e->getMessage());
        }

        // Test 3: Newsletter Subscription Email
        $this->info('3️⃣  Testing Newsletter Subscription Email...');
        try {
            $subscriber = new NewsletterSubscriber([
                'id' => 999,
                'email' => $email,
                'source' => 'website',
            ]);
            Mail::to($email)->send(new NewsletterSubscriptionConfirmationMail($subscriber));
            $this->line('   ✅ Newsletter subscription email sent');
            $testCount++;
        } catch (\Exception $e) {
            $this->error('   ❌ Failed: ' . $e->getMessage());
        }

        // Test 4: Blog Comment Moderation Email
        $this->info('4️⃣  Testing Blog Comment Moderation Email...');
        try {
            $admin = new User([
                'id' => 998,
                'name' => 'Admin',
                'email' => $email,
                'role' => 'manager',
            ]);
            $post = new BlogPost([
                'id' => 999,
                'title' => 'Top 10 Hidden Gems in Rome',
                'slug' => 'top-10-hidden-gems-rome',
            ]);
            $comment = new BlogComment([
                'id' => 999,
                'body' => 'Great article! I discovered the best gelato place through your recommendation.',
                'created_at' => now(),
            ]);
            $comment->user = new User([
                'id' => 992,
                'name' => 'John Doe',
                'email' => 'john@example.com',
            ]);
            Mail::to($email)->send(new BlogCommentModerationMail($admin, $comment, $post));
            $this->line('   ✅ Blog comment moderation email sent');
            $testCount++;
        } catch (\Exception $e) {
            $this->error('   ❌ Failed: ' . $e->getMessage());
        }

        $this->newLine();
        $this->info('✅ Email Test Complete!');
        $this->info("📧 Sent {$testCount} test emails");
        $this->info('🔍 Check MailHog at: http://localhost:8025');
        $this->newLine();
    }
}
