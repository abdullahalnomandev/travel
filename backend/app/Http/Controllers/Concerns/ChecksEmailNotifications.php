<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use App\Services\EmailNotificationService;

trait ChecksEmailNotifications
{
    protected function shouldSendEmail(string $emailType, ?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendEmail($emailType, $recipient);
    }

    protected function shouldSendCancellationRequestStatusEmail(?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendCancellationRequestStatusEmail($recipient);
    }

    protected function shouldSendTourApprovalRejectionEmail(?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendTourApprovalRejectionEmail($recipient);
    }

    protected function shouldSendVendorVerificationStatusEmail(?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendVendorVerificationStatusEmail($recipient);
    }

    protected function shouldSendWithdrawalStatusUpdateEmail(?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendWithdrawalStatusUpdateEmail($recipient);
    }

    protected function shouldSendNewReviewNotificationEmail(?User $recipient = null): bool
    {
        return EmailNotificationService::instance()->shouldSendNewReviewNotificationEmail($recipient);
    }
}
