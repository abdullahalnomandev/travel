<?php

use App\Http\Controllers\Admin\AdminActivityLogController;
use App\Http\Controllers\Admin\AdminAnalyticsController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminBokunAccountController;
use App\Http\Controllers\Admin\AdminBokunController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminWalletController;
use App\Http\Controllers\Admin\AdminCouponController;
use App\Http\Controllers\Admin\AdminBlogController;
use App\Http\Controllers\Admin\AdminBlogCommentController;
use App\Http\Controllers\Admin\AdminCustomerController;
use App\Http\Controllers\Admin\AdminManagerController;
use App\Http\Controllers\Admin\AdminNewsletterSubscriberController;
use App\Http\Controllers\Admin\AdminOrderController;
use App\Http\Controllers\Admin\AdminRefundRequestController;
use App\Http\Controllers\Admin\AdminPaymentController;
use App\Http\Controllers\Admin\AdminReviewController;
use App\Http\Controllers\Admin\AdminRoleController;
use App\Http\Controllers\Admin\AdminSettingsController;
use App\Http\Controllers\Admin\AdminSupportMessageController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\CouponValidationController;
use App\Http\Controllers\Admin\AdminTourController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BlogCommentController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\NewsletterController;
use App\Http\Controllers\NotificationPreferenceController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PartnershipController;
use App\Http\Controllers\PublicSettingsController;
use App\Http\Controllers\SitePageController;
use App\Http\Controllers\Admin\AdminSitePageController;
use App\Http\Controllers\RapydWebhookController;
use App\Http\Controllers\StripeWebhookController;
use App\Http\Controllers\TourController;
use App\Http\Controllers\TransferBookingFacetsController;
use App\Http\Controllers\TransferSearchController;
use App\Http\Controllers\TourFavoriteController;
use App\Http\Controllers\TourReviewController;
use App\Http\Controllers\UserDashboardController;
use App\Http\Controllers\UserOrderController;
use App\Http\Controllers\UserReviewController;
use App\Http\Controllers\UserTransactionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
    Route::post('/google', [AuthController::class, 'google'])->middleware('throttle:auth-login');
    Route::post('/login-code', [AuthController::class, 'requestLoginCode'])->middleware('throttle:6,1');
    Route::post('/login-code/verify', [AuthController::class, 'verifyLoginCode'])->middleware('throttle:auth-login');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    Route::post('/verify-email', [AuthController::class, 'verifyEmail'])->middleware('throttle:6,1');
    Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum');
    Route::put('/profile', [AuthController::class, 'updateProfile'])->middleware('auth:sanctum');
    Route::put('/password', [AuthController::class, 'changePassword'])->middleware('auth:sanctum');
    Route::delete('/account', [AuthController::class, 'destroyAccount'])->middleware('auth:sanctum');
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::post('/email/resend', [AuthController::class, 'resendVerification'])->middleware(['auth:sanctum', 'throttle:6,1']);
});

Route::get('/tours/facets', [TourController::class, 'facets']);
Route::get('/transfers/booking-facets', [TransferBookingFacetsController::class, 'show']);
Route::prefix('transfers')->group(function () {
    Route::get('/locations/from', [TransferSearchController::class, 'fromLocations']);
    Route::get('/locations/to', [TransferSearchController::class, 'toLocations']);
    Route::get('/available-dates', [TransferSearchController::class, 'availableDates']);
    Route::get('/quote', [TransferSearchController::class, 'quote']);
});
Route::get('/tours', [TourController::class, 'index']);
Route::get('/tours/featured', [TourController::class, 'featured']);
Route::get('/tours/top-rated', [TourController::class, 'topRated']);
Route::get('/tours/{tour}/reviews', [TourReviewController::class, 'index']);
Route::get('/tours/{tour}/availability', [TourController::class, 'availability']);
Route::post('/tours/{tour}/checkout-questions', [TourController::class, 'checkoutQuestions']);
Route::get('/tours/{tour}', [TourController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/tours/{tour}/reviews/eligibility', [TourReviewController::class, 'eligibility']);
    Route::post('/tours/{tour}/reviews', [TourReviewController::class, 'store']);
    Route::put('/tours/{tour}/reviews/mine', [TourReviewController::class, 'update']);
});

Route::get('/blog/posts', [BlogController::class, 'index']);
Route::get('/blog/posts/featured', [BlogController::class, 'featured']);
Route::get('/blog/posts/recent', [BlogController::class, 'recent']);
Route::get('/blog/categories', [BlogController::class, 'categories']);
Route::get('/blog/posts/{slug}/comments', [BlogCommentController::class, 'index']);
Route::get('/blog/posts/{slug}/related', [BlogController::class, 'related']);
Route::get('/blog/posts/{slug}', [BlogController::class, 'show']);

Route::get('/public/settings', [PublicSettingsController::class, 'show']);
Route::get('/site-pages', [SitePageController::class, 'index']);
Route::get('/site-pages/{sitePage:slug}', [SitePageController::class, 'show']);
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware(['optional.sanctum', 'throttle:12,1']);
Route::post('/partnership', [PartnershipController::class, 'store']);
Route::post('/newsletter/subscribe', [NewsletterController::class, 'store'])->middleware('optional.sanctum');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/broadcasting/auth', function (Request $request) {
        return Broadcast::auth($request);
    });

    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllRead']);
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::get('/notification-preferences', [NotificationPreferenceController::class, 'show']);
    Route::patch('/notification-preferences', [NotificationPreferenceController::class, 'update']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/blog/posts/{slug}/comments', [BlogCommentController::class, 'store']);
});

Route::middleware('auth:sanctum')->prefix('user')->group(function () {
    Route::get('/dashboard', [UserDashboardController::class, 'index']);
    Route::get('/favorites', [TourFavoriteController::class, 'index']);
    Route::post('/favorites/{tour}', [TourFavoriteController::class, 'store']);
    Route::delete('/favorites/{tour}', [TourFavoriteController::class, 'destroy']);
    Route::get('/orders', [UserOrderController::class, 'index']);
    Route::get('/orders/{order}', [UserOrderController::class, 'show']);
    Route::post('/orders/{order}/cancel', [UserOrderController::class, 'cancel']);
    Route::get('/transactions', [UserTransactionController::class, 'index']);
    Route::get('/reviews/pending', [UserReviewController::class, 'pending']);
    Route::get('/reviews/mine', [UserReviewController::class, 'mine']);
});

Route::post('/coupons/validate', [CouponValidationController::class, 'validate'])
    ->middleware('throttle:coupon-validate');

Route::post('/orders', [OrderController::class, 'store'])
    ->middleware(['optional.sanctum', 'throttle:order-create']);
Route::post('/orders/confirm-checkout', [OrderController::class, 'confirmCheckout'])
    ->middleware('throttle:order-create');
Route::get('/orders/{order}', [OrderController::class, 'show']);
Route::get('/orders/{order}/ticket/view', [OrderController::class, 'viewTicket'])
    ->middleware('signed')
    ->name('orders.ticket.view');
Route::get('/orders/{order}/ticket', [OrderController::class, 'downloadTicket']);
Route::post('/stripe/webhook', StripeWebhookController::class);
Route::post('/rapyd/webhook', RapydWebhookController::class);

Route::prefix('admin')->group(function () {
    Route::middleware(['auth:sanctum', 'admin.permission:dashboard'])->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index']);
        Route::get('/dashboard/user-statistics', [AdminDashboardController::class, 'userStatistics']);
        Route::get('/dashboard/revenue-statistics', [AdminDashboardController::class, 'revenueStatistics']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:analytics'])->group(function () {
        Route::get('/analytics', [AdminAnalyticsController::class, 'index']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:orders'])->group(function () {
        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
        Route::put('/orders/{order}', [AdminOrderController::class, 'update']);
        Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus']);
        Route::post('/orders/{order}/cancel', [AdminOrderController::class, 'cancel']);
        Route::delete('/orders/{order}', [AdminOrderController::class, 'destroy']);
        Route::get('/orders/{order}/invoice', [AdminOrderController::class, 'invoice']);
        Route::get('/orders/{order}/ticket', [AdminOrderController::class, 'downloadTicket']);

        Route::get('/refund-requests', [AdminRefundRequestController::class, 'index']);
        Route::post('/refund-requests/{order}/approve', [AdminRefundRequestController::class, 'approve']);
        Route::post('/refund-requests/{order}/reject', [AdminRefundRequestController::class, 'reject']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:customers'])->group(function () {
        Route::get('/customers/stats', [AdminCustomerController::class, 'stats']);
        Route::get('/customers', [AdminCustomerController::class, 'index']);
        Route::get('/customers/{customer}', [AdminCustomerController::class, 'show']);
        Route::patch('/customers/{customer}/status', [AdminCustomerController::class, 'updateStatus']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:payments'])->group(function () {
        Route::get('/payments/stats', [AdminPaymentController::class, 'stats']);
        Route::get('/payments', [AdminPaymentController::class, 'index']);
        Route::get('/payments/{payment}', [AdminPaymentController::class, 'show']);
        Route::post('/payments/{payment}/refund', [AdminPaymentController::class, 'refund']);
        Route::get('/wallet', [AdminWalletController::class, 'overview']);
        Route::get('/wallet/transactions', [AdminWalletController::class, 'transactions']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:coupons'])->group(function () {
        Route::get('/coupons', [AdminCouponController::class, 'index']);
        Route::post('/coupons', [AdminCouponController::class, 'store']);
        Route::put('/coupons/{coupon}', [AdminCouponController::class, 'update']);
        Route::delete('/coupons/{coupon}', [AdminCouponController::class, 'destroy']);
    });

    Route::middleware(['auth:sanctum', 'can.manage.managers'])->group(function () {
        Route::get('/roles', [AdminRoleController::class, 'index']);
        Route::post('/roles', [AdminRoleController::class, 'store']);
        Route::get('/roles/{role}', [AdminRoleController::class, 'show']);
        Route::put('/roles/{role}', [AdminRoleController::class, 'update']);
        Route::delete('/roles/{role}', [AdminRoleController::class, 'destroy']);
        Route::patch('/roles/{role}/toggle-status', [AdminRoleController::class, 'toggleStatus']);

        Route::get('/managers', [AdminManagerController::class, 'index']);
        Route::post('/managers', [AdminManagerController::class, 'store']);
        Route::get('/managers/{manager}', [AdminManagerController::class, 'show']);
        Route::put('/managers/{manager}', [AdminManagerController::class, 'update']);
        Route::delete('/managers/{manager}', [AdminManagerController::class, 'destroy']);
        Route::patch('/managers/{manager}/toggle-status', [AdminManagerController::class, 'toggleStatus']);
        Route::post('/managers/{manager}/regenerate-password', [AdminManagerController::class, 'regeneratePassword']);
        Route::put('/managers/{manager}/change-password', [AdminManagerController::class, 'changePassword']);
        Route::post('/managers/{manager}/impersonate', [AdminManagerController::class, 'impersonate']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:messages'])->group(function () {
        Route::get('/messages', [AdminSupportMessageController::class, 'index']);
        Route::get('/messages/{supportMessage}', [AdminSupportMessageController::class, 'show']);
        Route::post('/messages/{supportMessage}/reply', [AdminSupportMessageController::class, 'reply']);
        Route::patch('/messages/{supportMessage}/status', [AdminSupportMessageController::class, 'updateStatus']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:newsletter'])->group(function () {
        Route::get('/newsletter/stats', [AdminNewsletterSubscriberController::class, 'stats']);
        Route::get('/newsletter/subscribers', [AdminNewsletterSubscriberController::class, 'index']);
        Route::delete('/newsletter/subscribers/{subscriber}', [AdminNewsletterSubscriberController::class, 'destroy']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:reviews'])->group(function () {
        Route::get('/reviews/stats', [AdminReviewController::class, 'stats']);
        Route::get('/reviews', [AdminReviewController::class, 'index']);
        Route::post('/reviews', [AdminReviewController::class, 'store']);
        Route::put('/reviews/{review}', [AdminReviewController::class, 'update']);
        Route::put('/reviews/{review}/respond', [AdminReviewController::class, 'respond']);
        Route::delete('/reviews/{review}/respond', [AdminReviewController::class, 'deleteResponse']);
        Route::delete('/reviews/{review}', [AdminReviewController::class, 'destroy']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:tours'])->group(function () {
        Route::get('/tours', [AdminTourController::class, 'index']);
        Route::patch('/tours/bulk-status', [AdminTourController::class, 'bulkUpdateStatus']);
        Route::get('/tours/{tour}', [AdminTourController::class, 'show']);
        Route::put('/tours/{tour}', [AdminTourController::class, 'update']);
        Route::delete('/tours/{tour}', [AdminTourController::class, 'destroy']);
        Route::patch('/tours/{tour}/toggle-status', [AdminTourController::class, 'toggleStatus']);
        Route::patch('/tours/{tour}/suspend', [AdminTourController::class, 'suspend']);
        Route::patch('/tours/{tour}/reinstate', [AdminTourController::class, 'reinstate']);
        Route::get('/tours/{tour}/timeline', [AdminTourController::class, 'timeline']);
        Route::get('/tours/newly-synced', [AdminTourController::class, 'newlySynced']);
        Route::post('/tours/newly-synced/dismiss', [AdminTourController::class, 'dismissNewlySynced']);
        Route::post('/tours/{tour}/bokun/preview', [AdminTourController::class, 'previewBokunResync']);
        Route::post('/tours/{tour}/bokun/resync', [AdminTourController::class, 'applyBokunResync']);

        Route::get('/bokun', [AdminBokunController::class, 'show']);
        Route::post('/bokun/test', [AdminBokunController::class, 'test']);
        Route::get('/bokun/accounts', [AdminBokunAccountController::class, 'index']);
        Route::post('/bokun/accounts', [AdminBokunAccountController::class, 'store']);
        Route::put('/bokun/accounts/sync', [AdminBokunAccountController::class, 'sync']);
        Route::put('/bokun/accounts/{bokunAccount}', [AdminBokunAccountController::class, 'update']);
        Route::patch('/bokun/accounts/{bokunAccount}/archive', [AdminBokunAccountController::class, 'archive']);
        Route::patch('/bokun/accounts/{bokunAccount}/restore', [AdminBokunAccountController::class, 'restore']);
        Route::post('/bokun/sync', [AdminBokunController::class, 'sync']);
        Route::get('/bokun/sync/status', [AdminBokunController::class, 'syncStatus']);
        Route::post('/bokun/sync/stop', [AdminBokunController::class, 'stopSync']);
        Route::get('/bokun/sync/history', [AdminBokunController::class, 'syncHistory']);

        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{category}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy']);

    });

    Route::middleware(['auth:sanctum', 'admin.permission:blog'])->group(function () {
        Route::get('/blog/posts', [AdminBlogController::class, 'index']);
        Route::post('/blog/posts', [AdminBlogController::class, 'store']);
        Route::post('/blog/posts/translate-content', [AdminBlogController::class, 'translateContent']);
        Route::get('/blog/posts/{post}', [AdminBlogController::class, 'show']);
        Route::put('/blog/posts/{post}', [AdminBlogController::class, 'update']);
        Route::delete('/blog/posts/{post}', [AdminBlogController::class, 'destroy']);
        Route::patch('/blog/posts/{post}/toggle-status', [AdminBlogController::class, 'toggleStatus']);
        Route::get('/blog/comments', [AdminBlogCommentController::class, 'index']);
        Route::post('/blog/comments/{comment}/reply', [AdminBlogCommentController::class, 'reply']);
        Route::delete('/blog/comments/{comment}', [AdminBlogCommentController::class, 'destroy']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:logs'])->group(function () {
        Route::get('/activity-logs', [AdminActivityLogController::class, 'index']);
    });

    Route::middleware(['auth:sanctum', 'admin.permission:dashboard'])->group(function () {
        Route::get('/site-pages', [AdminSitePageController::class, 'index']);
        Route::get('/site-pages/{sitePage:slug}', [AdminSitePageController::class, 'show']);
        Route::put('/site-pages/{sitePage:slug}', [AdminSitePageController::class, 'update']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/settings', [AdminSettingsController::class, 'show']);
        Route::put('/settings/{section}', [AdminSettingsController::class, 'update']);
    });
});

