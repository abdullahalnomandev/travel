<?php

namespace App\Services;

use App\Mail\OrderCancelledMail;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SupportMessage;
use App\Models\Tour;
use App\Models\TourReview;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\Withdrawal;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;

class NotificationService
{
    public function __construct(private readonly SocketNotificationPublisher $socketPublisher) {}

    public function notifyUser(
        User $user,
        string $type,
        string $category,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?array $data = null,
    ): ?UserNotification {
        if (! $user->wantsNotificationCategory($category)) {
            return null;
        }

        $notification = UserNotification::query()->create([
            'user_id' => $user->id,
            'type' => $type,
            'category' => $category,
            'title' => $title,
            'message' => $message,
            'action_url' => $actionUrl,
            'data' => $data,
        ]);

        $this->socketPublisher->publish($notification);

        return $notification;
    }

    public function notifyAdminsWithPermission(
        string $permission,
        string $type,
        string $category,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?array $data = null,
    ): void {
        foreach ($this->adminsWithPermission($permission) as $admin) {
            $this->notifyUser($admin, $type, $category, $title, $message, $actionUrl, $data);
        }
    }

    public function userRegistered(User $user): void
    {
        if ($user->role === 'user') {
            $this->notifyUser(
                $user,
                UserNotification::TYPE_WELCOME,
                UserNotification::CATEGORY_ACCOUNT,
                'Welcome to Tour Management',
                'Your account has been created successfully. Start exploring tours and book your next adventure.',
                '/user/bookings',
            );

            $this->notifyAdminsWithPermission(
                'customers',
                UserNotification::TYPE_USER_REGISTERED,
                UserNotification::CATEGORY_USERS,
                'New customer registered',
                "{$user->name} ({$user->email}) just created an account.",
                '/admin/customers',
                ['user_id' => $user->id],
            );
        }

        if ($user->role === 'vendor') {
            $this->notifyAdminsWithPermission(
                'customers',
                UserNotification::TYPE_USER_REGISTERED,
                UserNotification::CATEGORY_USERS,
                'New vendor registered',
                "{$user->name} ({$user->email}) registered as a vendor.",
                '/admin/customers',
                ['user_id' => $user->id, 'role' => 'vendor'],
            );
        }
    }

    public function orderCreated(Order $order): void
    {
        $order->loadMissing('tour');
        $tour = $order->tour;
        $amount = number_format($order->total_amount / 100, 2);
        $message = "{$order->customer_name} placed order {$order->order_number} for {$order->tour_title} ({$order->guest_count} guests, {$order->currency} {$amount}).";

        if ($tour && EmailNotificationService::instance()->isNotificationSettingEnabled('new_booking')) {
            $this->notifyAdminsWithPermission(
                'orders',
                UserNotification::TYPE_ORDER_CREATED,
                UserNotification::CATEGORY_ORDERS,
                'New order received',
                $message,
                '/admin/orders/'.$order->order_number,
                ['order_number' => $order->order_number],
            );
        }


        $customer = $this->resolveOrderCustomer($order);

        if ($customer) {
            $this->notifyUser(
                $customer,
                UserNotification::TYPE_ORDER_CREATED,
                UserNotification::CATEGORY_ORDERS,
                'Booking started',
                "Your booking {$order->order_number} for {$order->tour_title} is pending payment.",
                '/user/bookings/'.$order->order_number,
                ['order_number' => $order->order_number],
            );
        }
    }

    public function orderPaid(Order $order, ?Payment $payment = null): void
    {
        $order->loadMissing('tour', 'payment');
        $payment ??= $order->payment;
        $tour = $order->tour;
        $amount = number_format($order->total_amount / 100, 2);

        if ($tour && EmailNotificationService::instance()->isNotificationSettingEnabled('new_order')) {
            $this->notifyAdminsWithPermission(
                'orders',
                UserNotification::TYPE_ORDER_PAID,
                UserNotification::CATEGORY_ORDERS,
                'Order confirmed',
                "Order {$order->order_number} for {$order->tour_title} has been paid and confirmed.",
                '/admin/orders/'.$order->order_number,
                ['order_number' => $order->order_number],
            );
        }

        if ($payment && $tour) {
            $this->notifyAdminsWithPermission(
                'payments',
                UserNotification::TYPE_PAYMENT_RECEIVED,
                UserNotification::CATEGORY_PAYMENTS,
                'Payment received',
                "Payment of {$order->currency} {$amount} received for order {$order->order_number}.",
                '/admin/payments',
                ['transaction_number' => $payment->transaction_number],
            );
        }


        $customer = $this->resolveOrderCustomer($order);

        if ($customer) {
            $this->notifyUser(
                $customer,
                UserNotification::TYPE_ORDER_PAID,
                UserNotification::CATEGORY_ORDERS,
                'Booking confirmed',
                "Your booking for {$order->tour_title} on {$order->tour_date->format('M j, Y')} is confirmed.",
                '/user/bookings/'.$order->order_number,
                ['order_number' => $order->order_number],
            );
        }
    }

    public function orderCancelled(Order $order, ?User $actor = null): void
    {
        $order->loadMissing('tour', 'payment', 'user');
        $actorLabel = $this->actorLabel($actor);

        $message = "Your booking {$order->order_number} for {$order->tour_title} has been cancelled by {$actorLabel}.";

        $this->notifyAdminsWithPermission(
            'orders',
            UserNotification::TYPE_ORDER_CANCELLED,
            UserNotification::CATEGORY_ORDERS,
            'Order cancelled',
            "Order {$order->order_number} for {$order->tour_title} was cancelled.",
            '/admin/orders/'.$order->order_number,
            ['order_number' => $order->order_number],
        );

        EmailNotificationService::instance()->sendOrderCancelledAdminEmails($order);

        $customer = $this->resolveOrderCustomer($order);

        if ($customer) {
            $this->notifyUser(
                $customer,
                UserNotification::TYPE_ORDER_CANCELLED,
                UserNotification::CATEGORY_ORDERS,
                'Booking cancelled',
                $message,
                '/user/bookings/'.$order->order_number,
                ['order_number' => $order->order_number, 'status' => 'Cancelled'],
            );
        }

        $emailNotifications = EmailNotificationService::instance();

        if (
            filled($order->customer_email)
            && $emailNotifications->shouldSendOrderCancelledCustomerEmail($order->user)
        ) {
            $refundHours = max(
                1,
                (int) ($order->cancellation_hours ?? $order->tour?->cancellation_time ?? 72),
            );

            Mail::to($order->customer_email)->send(new OrderCancelledMail($order, $refundHours));
        }
    }

    public function orderStatusUpdated(Order $order, string $previousStatus, string $statusLabel, ?User $actor = null): void
    {
        if ($order->status === Order::STATUS_CANCELLED) {
            $this->orderCancelled($order, $actor);

            return;
        }

        $customer = $this->resolveOrderCustomer($order);

        if (! $customer) {
            return;
        }

        $actorLabel = $this->actorLabel($actor);
        $tourDate = $order->tour_date?->format('M j, Y') ?? 'your selected date';

        [$type, $title, $message] = match (true) {
            $order->status === Order::STATUS_PAID && $statusLabel === 'Completed' => [
                UserNotification::TYPE_ORDER_STATUS_UPDATED,
                'Booking completed',
                "Your booking for {$order->tour_title} on {$tourDate} has been marked as completed by {$actorLabel}.",
            ],
            $order->status === Order::STATUS_PAID => [
                UserNotification::TYPE_ORDER_PAID,
                'Booking confirmed',
                "Your booking for {$order->tour_title} on {$tourDate} has been confirmed by {$actorLabel}.",
            ],
            $order->status === Order::STATUS_PENDING => [
                UserNotification::TYPE_ORDER_STATUS_UPDATED,
                'Booking pending',
                "Your booking {$order->order_number} for {$order->tour_title} is now marked as pending by {$actorLabel}.",
            ],
            $order->status === Order::STATUS_FAILED => [
                UserNotification::TYPE_ORDER_STATUS_UPDATED,
                'Booking failed',
                "Your booking {$order->order_number} for {$order->tour_title} was marked as failed by {$actorLabel}.",
            ],
            default => [
                UserNotification::TYPE_ORDER_STATUS_UPDATED,
                'Booking updated',
                "Your booking {$order->order_number} status has been updated to {$statusLabel} by {$actorLabel}.",
            ],
        };

        $this->notifyUser(
            $customer,
            $type,
            UserNotification::CATEGORY_ORDERS,
            $title,
            $message,
            '/user/bookings/'.$order->order_number,
            ['order_number' => $order->order_number, 'status' => $statusLabel],
        );
    }

    public function paymentRefunded(Payment $payment, ?User $actor = null): void
    {
        $payment->loadMissing('order.tour');
        $order = $payment->order;

        if (! $order) {
            return;
        }

        $amount = number_format(($payment->refund_amount ?? $payment->amount) / 100, 2);
        $tour = $order->tour;
        $actorLabel = $this->actorLabel($actor);

        if ($tour) {
            $this->notifyAdminsWithPermission(
                'payments',
                UserNotification::TYPE_PAYMENT_REFUNDED,
                UserNotification::CATEGORY_PAYMENTS,
                'Payment refunded',
                "Refund of {$order->currency} {$amount} issued for order {$order->order_number}.",
                '/admin/payments',
                ['transaction_number' => $payment->transaction_number],
            );
        }


        $customer = $this->resolveOrderCustomer($order);

        if ($customer) {
            $this->notifyUser(
                $customer,
                UserNotification::TYPE_PAYMENT_REFUNDED,
                UserNotification::CATEGORY_PAYMENTS,
                'Refund processed',
                "A refund of {$order->currency} {$amount} has been issued by {$actorLabel} for order {$order->order_number}.",
                '/user/bookings/'.$order->order_number,
                ['order_number' => $order->order_number],
            );
        }
    }

    public function reviewCreated(TourReview $review): void
    {
        $review->loadMissing('tour');
        $tour = $review->tour;

        if (! $tour) {
            return;
        }

        $message = "{$review->customer_name} left a {$review->rating}-star review on {$tour->title}.";

        if (EmailNotificationService::instance()->isNotificationSettingEnabled('new_review')) {
            $this->notifyAdminsWithPermission(
                'reviews',
                UserNotification::TYPE_REVIEW_CREATED,
                UserNotification::CATEGORY_REVIEWS,
                'New review published',
                $message,
                '/admin/reviews',
                ['review_id' => $review->id, 'tour_id' => $tour->id],
            );
        }

    }

    public function supportMessageReceived(SupportMessage $supportMessage): void
    {
        if (! EmailNotificationService::instance()->isNotificationSettingEnabled('new_message')) {
            return;
        }

        $this->notifyAdminsWithPermission(
            'messages',
            UserNotification::TYPE_SUPPORT_MESSAGE,
            UserNotification::CATEGORY_MESSAGES,
            'New support message',
            "{$supportMessage->name} sent a message: {$supportMessage->subject}",
            '/admin/messages',
            ['support_message_id' => $supportMessage->id],
        );
    }

    public function vendorWithdrawalProcessing(Withdrawal $withdrawal): void
    {
        $this->notifyVendorAboutWithdrawal(
            $withdrawal,
            UserNotification::TYPE_VENDOR_WITHDRAWAL_PROCESSING,
            'Withdrawal processing',
            fn (Withdrawal $w) => "Your withdrawal request {$w->withdrawal_number} for {$w->currency} "
                .number_format($w->net_amount / 100, 2).' is now being processed.',
        );
    }

    public function vendorWithdrawalCompleted(Withdrawal $withdrawal): void
    {
        $this->notifyVendorAboutWithdrawal(
            $withdrawal,
            UserNotification::TYPE_VENDOR_WITHDRAWAL_COMPLETED,
            'Withdrawal approved',
            fn (Withdrawal $w) => "Your withdrawal request {$w->withdrawal_number} for {$w->currency} "
                .number_format($w->net_amount / 100, 2).' has been approved and paid.',
        );
    }

    public function vendorWithdrawalRejected(Withdrawal $withdrawal): void
    {
        $this->notifyVendorAboutWithdrawal(
            $withdrawal,
            UserNotification::TYPE_VENDOR_WITHDRAWAL_REJECTED,
            'Withdrawal rejected',
            function (Withdrawal $w) {
                $message = "Your withdrawal request {$w->withdrawal_number} for {$w->currency} "
                    .number_format($w->net_amount / 100, 2).' was rejected.';

                if (filled($w->admin_note)) {
                    $message .= " Reason: {$w->admin_note}";
                }

                return $message.' The amount has been returned to your wallet.';
            },
        );
    }

    private function notifyVendorAboutWithdrawal(
        Withdrawal $withdrawal,
        string $type,
        string $title,
        callable $messageBuilder,
    ): void {
        $withdrawal->loadMissing('wallet.user');
        $vendor = $withdrawal->wallet?->user;

        if (! $vendor) {
            return;
        }

        $this->notifyUser(
            $vendor,
            $type,
            UserNotification::CATEGORY_PAYMENTS,
            $title,
            $messageBuilder($withdrawal),
            '/vendor/wallet',
            ['withdrawal_number' => $withdrawal->withdrawal_number],
        );
    }

    private function resolveOrderCustomer(Order $order): ?User
    {
        if ($order->user_id) {
            return User::query()->find($order->user_id);
        }

        if (! filled($order->customer_email)) {
            return null;
        }

        return User::query()
            ->where('email', $order->customer_email)
            ->where('role', 'user')
            ->first();
    }

    private function actorLabel(?User $actor): string
    {
        return match ($actor?->role) {
            'vendor' => 'the vendor',
            'admin', 'manager' => 'the administrator',
            'user' => 'you',
            default => 'the customer',
        };
    }

    private function adminsWithPermission(string $permission): Collection
    {
        return User::query()
            ->where(function ($query) use ($permission) {
                $query->where('role', 'admin')
                    ->orWhere(function ($builder) use ($permission) {
                        $builder->where('role', 'manager')
                            ->where('status', 'Active')
                            ->where(function ($permissionQuery) use ($permission) {
                                $permissionQuery
                                    ->whereHas('adminRole', fn ($roleQuery) => $roleQuery->whereJsonContains('permissions', $permission))
                                    ->orWhereJsonContains('permissions', $permission);
                            });
                    });
            })
            ->get();
    }
}
