<?php

namespace App\Providers;

use App\Mail\Transport\HttpTransport;
use App\Models\Order;
use App\Models\Payment;
use App\Observers\OrderObserver;
use App\Observers\PaymentObserver;
use App\Support\RateLimitMessages;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Payment::observe(PaymentObserver::class);
        Order::observe(OrderObserver::class);
        $this->registerHttpMailTransport();
        $this->configureRateLimiting();
    }

    private function registerHttpMailTransport(): void
    {
        Mail::extend('http', function (array $config = []) {
            return new HttpTransport(
                url: $config['api_url'] ?? null,
                apiKey: $config['api_key'] ?? null,
                fromName: $config['from_name'] ?? config('mail.from.name'),
                timeout: (int) ($config['timeout'] ?? 30),
            );
        });
    }

    private function configureRateLimiting(): void
    {
        RateLimiter::for('coupon-validate', function (Request $request) {
            $config = config('rate_limits.coupon_validate');
            $key = ($request->user()?->id ? 'user:'.$request->user()->id : 'ip:'.$request->ip()).':coupon-validate';

            return Limit::perMinutes(
                max(1, (int) ($config['decay_minutes'] ?? 1)),
                max(1, (int) ($config['max_attempts'] ?? 8))
            )
                ->by($key)
                ->response(function (Request $request, array $headers) {
                    $seconds = (int) ($headers['Retry-After'] ?? 60);

                    return response()->json(
                        RateLimitMessages::payload(
                            RateLimitMessages::couponValidate($seconds),
                            $headers
                        ),
                        429,
                        $headers
                    );
                });
        });

        RateLimiter::for('order-create', function (Request $request) {
            $config = config('rate_limits.order_create');
            $key = ($request->user()?->id ? 'user:'.$request->user()->id : 'ip:'.$request->ip()).':order-create';

            return Limit::perMinutes(
                max(1, (int) ($config['decay_minutes'] ?? 1)),
                max(1, (int) ($config['max_attempts'] ?? 5))
            )
                ->by($key)
                ->response(function (Request $request, array $headers) {
                    $seconds = (int) ($headers['Retry-After'] ?? 60);

                    return response()->json(
                        RateLimitMessages::payload(
                            RateLimitMessages::orderCreate($seconds),
                            $headers
                        ),
                        429,
                        $headers
                    );
                });
        });

        RateLimiter::for('auth-login', function (Request $request) {
            $config = config('rate_limits.auth_login');
            $email = strtolower(trim((string) $request->input('email', '')));
            $key = 'login:'.($email !== '' ? $email.'|' : '').$request->ip();

            return Limit::perMinutes(
                max(1, (int) ($config['decay_minutes'] ?? 1)),
                max(1, (int) ($config['max_attempts'] ?? 5))
            )
                ->by($key)
                ->response(function (Request $request, array $headers) {
                    $seconds = (int) ($headers['Retry-After'] ?? 60);

                    return response()->json(
                        RateLimitMessages::payload(
                            RateLimitMessages::authLogin($seconds),
                            $headers
                        ),
                        429,
                        $headers
                    );
                });
        });
    }
}
