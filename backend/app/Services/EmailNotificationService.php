<?php

namespace App\Services;

use App\Models\AdminSetting;
use App\Models\Order;
use App\Models\User;
use App\Mail\AdminOrderEventMail;
use App\Support\AdminNotificationRecipients;
use App\Support\EmailNotificationRules;
use Illuminate\Contracts\Mail\Mailable;
use Illuminate\Support\Facades\Mail;

class EmailNotificationService
{
    public function __construct(private readonly AdminSetting $settings) {}

    public static function instance(): self
    {
        return new self(AdminSetting::instance());
    }

    public function shouldDeliver(string $emailType, string $audience, ?User $recipient = null): bool
    {
        $mode = EmailNotificationRules::mode($emailType, $audience);

        if ($mode === null) {
            return false;
        }

        if ($mode === EmailNotificationRules::MODE_FIXED) {
            return true;
        }

        $settingKey = EmailNotificationRules::adminSettingKey($emailType, $audience);

        if ($settingKey === null || ! $this->isNotificationSettingEnabled($settingKey)) {
            return false;
        }

        if ($recipient && in_array($audience, [
            EmailNotificationRules::AUDIENCE_CUSTOMER,
            EmailNotificationRules::AUDIENCE_VENDOR,
        ], true)) {
            return $recipient->wantsEmailNotification($emailType);
        }

        return true;
    }

    /**
     * @deprecated Use shouldDeliver() with an explicit audience.
     */
    public function shouldSendEmail(string $emailType, ?User $recipient = null): bool
    {
        $audience = $recipient?->isVendor()
            ? EmailNotificationRules::AUDIENCE_VENDOR
            : EmailNotificationRules::AUDIENCE_CUSTOMER;

        return $this->shouldDeliver($emailType, $audience, $recipient);
    }

    public function isNotificationSettingEnabled(string $settingKey): bool
    {
        $notifications = AdminSetting::instance()->notifications ?? [];

        return match ($settingKey) {
            'email_order_confirmation' => (bool) ($notifications['email_order_confirmation'] ?? true),
            'email_order_ready_for_review' => (bool) ($notifications['email_order_ready_for_review'] ?? true),
            'email_payment_refund_confirmation' => (bool) ($notifications['email_payment_refund_confirmation'] ?? true),
            'email_cancellation_request_status' => (bool) ($notifications['email_cancellation_request_status'] ?? true),
            'email_cancellation_vendor_decision' => (bool) ($notifications['email_cancellation_vendor_decision'] ?? true),
            'email_welcome_to_customers' => (bool) ($notifications['email_welcome_to_customers'] ?? true),
            'email_vendor_registration_welcome' => (bool) ($notifications['email_vendor_registration_welcome'] ?? true),
            'email_suspicious_activity_alerts' => (bool) ($notifications['email_suspicious_activity_alerts'] ?? false),
            'email_newsletter_subscription_confirmation' => (bool) ($notifications['email_newsletter_subscription_confirmation'] ?? true),
            'email_tour_approval_rejection' => (bool) ($notifications['email_tour_approval_rejection'] ?? true),
            'email_vendor_verification_status' => (bool) ($notifications['email_vendor_verification_status'] ?? true),
            'email_vendor_verification_submitted' => (bool) ($notifications['email_vendor_verification_submitted'] ?? true),
            'email_tour_submitted' => (bool) ($notifications['email_tour_submitted'] ?? true),
            'email_withdrawal_status_updates' => (bool) ($notifications['email_withdrawal_status_updates'] ?? true),
            'email_settlement_invoice_details' => (bool) ($notifications['email_settlement_invoice_details'] ?? true),
            'email_settlement_invoice_paid_vendor' => (bool) ($notifications['email_settlement_invoice_paid_vendor'] ?? true),
            'email_settlement_invoice_paid_admin' => (bool) ($notifications['email_settlement_invoice_paid_admin'] ?? true),
            'email_new_review_notification' => (bool) ($notifications['email_new_review_notification'] ?? true),
            'email_order_received' => (bool) ($notifications['email_order_received'] ?? true),
            'email_order_cancelled_notice' => (bool) ($notifications['email_order_cancelled_notice'] ?? true),
            'email_vendor_cancellation_request' => (bool) ($notifications['email_vendor_cancellation_request'] ?? true),
            'email_new_customer_registration' => (bool) ($notifications['email_new_customer_registration'] ?? true),
            'email_new_vendor_registration' => (bool) ($notifications['email_new_vendor_registration'] ?? true),
            'email_blog_comment_moderation' => (bool) ($notifications['email_blog_comment_moderation'] ?? true),
            'new_booking' => (bool) ($notifications['new_booking'] ?? true),
            'new_order' => (bool) ($notifications['new_order'] ?? true),
            'cancellation' => (bool) ($notifications['cancellation'] ?? true),
            'new_review' => (bool) ($notifications['new_review'] ?? false),
            'low_availability' => (bool) ($notifications['low_availability'] ?? true),
            'new_message' => (bool) ($notifications['new_message'] ?? true),
            default => true,
        };
    }

    /**
     * @deprecated Use isNotificationSettingEnabled().
     */
    public function isEnabledInAdminSettings(string $emailType): bool
    {
        $key = EmailNotificationRules::adminSettingKey($emailType, EmailNotificationRules::AUDIENCE_ADMIN)
            ?? EmailNotificationRules::adminSettingKey($emailType, EmailNotificationRules::AUDIENCE_CUSTOMER)
            ?? EmailNotificationRules::adminSettingKey($emailType, EmailNotificationRules::AUDIENCE_VENDOR);

        return $key ? $this->isNotificationSettingEnabled($key) : true;
    }

    public function sendToAdmin(string $emailType, callable $mailableFactory): void
    {
        if (! $this->shouldDeliver($emailType, EmailNotificationRules::AUDIENCE_ADMIN)) {
            return;
        }

        $admin = AdminNotificationRecipients::primaryAdminUser();

        foreach (AdminNotificationRecipients::emails() as $email) {
            Mail::to($email)->send($mailableFactory($admin, $email));
        }
    }

    public function sendToUserIfAllowed(string $emailType, string $audience, User $user, Mailable $mailable): void
    {
        if (! $this->shouldDeliver($emailType, $audience, $user)) {
            return;
        }

        Mail::to($user->email)->send($mailable);
    }

    public function shouldSendOrderConfirmedEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('order_confirmed', EmailNotificationRules::AUDIENCE_CUSTOMER, $recipient);
    }

    public function shouldSendOrderReadyForReviewEmail(?User $recipient = null): bool
    {
        return $this->isNotificationSettingEnabled('email_order_ready_for_review')
            && ($recipient === null || $recipient->wantsEmailNotification('order_ready_for_review'));
    }

    public function shouldSendPaymentRefundConfirmationEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('payment_refund_confirmation', EmailNotificationRules::AUDIENCE_CUSTOMER, $recipient);
    }

    public function shouldSendAdminPaymentRefundEmail(): bool
    {
        return $this->shouldDeliver('payment_refund_confirmation', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendCancellationRequestStatusEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('cancellation_request_status', EmailNotificationRules::AUDIENCE_CUSTOMER, $recipient);
    }

    public function shouldSendVendorCancellationDecisionEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('cancellation_request_status', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendWelcomeEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('welcome_email', EmailNotificationRules::AUDIENCE_CUSTOMER, $recipient);
    }

    public function shouldSendVendorRegistrationWelcomeEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('vendor_registration_welcome', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendSuspiciousActivityAlert(?User $recipient = null): bool
    {
        return $this->isNotificationSettingEnabled('email_suspicious_activity_alerts')
            && ($recipient === null || $recipient->wantsEmailNotification('suspicious_activity_alerts'));
    }

    public function shouldSendNewsletterSubscriptionConfirmationEmail(?User $recipient = null): bool
    {
        return $this->isNotificationSettingEnabled('email_newsletter_subscription_confirmation')
            && ($recipient === null || $recipient->wantsEmailNotification('newsletter_subscription_confirmation'));
    }

    public function shouldSendTourApprovalRejectionEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('tour_approval_rejection', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendVendorVerificationStatusEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('vendor_verification_status', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendVendorVerificationSubmittedAdminEmail(): bool
    {
        return $this->shouldDeliver('vendor_verification_submitted', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendTourSubmittedAdminEmail(): bool
    {
        return $this->shouldDeliver('tour_submitted', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendWithdrawalStatusUpdateEmail(?User $recipient = null): bool
    {
        return $this->isNotificationSettingEnabled('email_withdrawal_status_updates')
            && ($recipient === null || $recipient->wantsEmailNotification('withdrawal_status_updates'));
    }

    public function shouldSendSettlementInvoiceEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('settlement_invoice_details', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendSettlementInvoicePaidVendorEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('settlement_invoice_paid', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendSettlementInvoicePaidAdminEmail(): bool
    {
        return $this->shouldDeliver('settlement_invoice_paid', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendNewReviewNotificationEmail(?User $recipient = null): bool
    {
        return $this->isNotificationSettingEnabled('email_new_review_notification')
            && $this->isNotificationSettingEnabled('new_review')
            && ($recipient === null || $recipient->wantsEmailNotification('new_review_notification'));
    }

    public function shouldSendOrderReceivedEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('order_received', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendAdminNewOrderEmail(): bool
    {
        return $this->shouldDeliver('new_order', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendOrderCancelledCustomerEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('order_cancelled', EmailNotificationRules::AUDIENCE_CUSTOMER, $recipient);
    }

    public function shouldSendOrderCancelledVendorEmail(?User $recipient = null): bool
    {
        return $this->shouldDeliver('order_cancelled', EmailNotificationRules::AUDIENCE_VENDOR, $recipient);
    }

    public function shouldSendOrderCancelledAdminEmail(): bool
    {
        return $this->isNotificationSettingEnabled('cancellation')
            || $this->isNotificationSettingEnabled('email_order_cancelled_notice');
    }

    public function sendOrderCancelledAdminEmails(Order $order): void
    {
        if (! $this->shouldSendOrderCancelledAdminEmail()) {
            return;
        }

        $admin = AdminNotificationRecipients::primaryAdminUser();

        foreach (AdminNotificationRecipients::emails() as $email) {
            Mail::to($email)->send(new AdminOrderEventMail($admin, $order, 'cancelled'));
        }
    }

    public function shouldSendVendorCancellationRequestAdminEmail(): bool
    {
        return $this->shouldDeliver('vendor_cancellation_request', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendNewCustomerRegistrationEmail(): bool
    {
        return $this->shouldDeliver('new_customer_registration', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendNewVendorRegistrationEmail(): bool
    {
        return $this->shouldDeliver('new_vendor_registration', EmailNotificationRules::AUDIENCE_ADMIN);
    }

    public function shouldSendBlogCommentModerationEmail(): bool
    {
        return $this->isNotificationSettingEnabled('email_blog_comment_moderation');
    }
}
