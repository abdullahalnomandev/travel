<?php

namespace App\Support;

class FrontendUrl
{
    public static function base(): string
    {
        return rtrim((string) config('services.stripe.frontend_url', 'http://localhost:3100'), '/');
    }

    public static function orderTrack(string $orderNumber): string
    {
        return self::base().'/order-track?order='.urlencode($orderNumber);
    }

    public static function vendorSettlementInvoice(string $invoiceNumber): string
    {
        return self::base().'/vendor/wallet?invoice='.urlencode($invoiceNumber);
    }

    public static function tours(): string
    {
        return self::base().'/tours';
    }

    public static function bookingShow(string $orderNumber): string
    {
        return self::base().'/account/bookings/'.urlencode($orderNumber);
    }

    public static function reviewOrder(string $orderNumber): string
    {
        return self::base().'/user/reviews?order='.urlencode($orderNumber);
    }

    public static function accountSettings(): string
    {
        return self::base().'/account/settings';
    }

    public static function support(): string
    {
        return self::base().'/support';
    }

    public static function vendorTourShow(int|string $tourId): string
    {
        return self::base().'/vendor/tours/'.$tourId;
    }

    public static function vendorTourCreate(): string
    {
        return self::base().'/vendor/tours/create';
    }

    public static function vendorTourEdit(int|string $tourId): string
    {
        return self::base().'/vendor/tours/'.$tourId.'/edit';
    }

    public static function vendorVerification(): string
    {
        return self::base().'/vendor/verification';
    }

    public static function vendorWallet(): string
    {
        return self::base().'/vendor/wallet';
    }

    public static function vendorOrderShow(int|string $orderId): string
    {
        return self::base().'/vendor/orders/'.$orderId;
    }

    public static function vendorReviewShow(int|string $reviewId): string
    {
        return self::base().'/vendor/reviews/'.$reviewId;
    }

    public static function adminCustomers(): string
    {
        return self::base().'/admin/customers';
    }

    public static function adminCustomerShow(int|string $customerId): string
    {
        return self::base().'/admin/customers/'.$customerId;
    }

    public static function adminVendorShow(int|string $vendorId): string
    {
        return self::base().'/admin/vendors/'.$vendorId;
    }

    public static function adminBlogCommentShow(int|string $commentId): string
    {
        return self::base().'/admin/blog/comments/'.$commentId;
    }

    public static function adminOrderShow(string $orderNumber): string
    {
        return self::base().'/admin/orders/'.$orderNumber;
    }

    public static function adminTourApprovals(): string
    {
        return self::base().'/admin/tour-approvals';
    }

    public static function adminVendorVerifications(): string
    {
        return self::base().'/admin/vendor-verifications';
    }

    public static function adminReviews(): string
    {
        return self::base().'/admin/reviews';
    }
}
