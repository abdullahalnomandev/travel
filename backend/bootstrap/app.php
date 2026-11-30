<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->validateCsrfTokens(except: [
            'api/stripe/webhook',
            'api/rapyd/webhook',
        ]);

        $middleware->alias([
            'can.manage.managers' => \App\Http\Middleware\EnsureCanManageManagers::class,
            'admin.permission' => \App\Http\Middleware\EnsureAdminPermission::class,
            'optional.sanctum' => \App\Http\Middleware\OptionalSanctumAuth::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Any exception our own controllers didn't already catch and turn
        // into an intentional, friendly JSON error (e.g. a business
        // exception like OrderCancellationException) is unexpected — things
        // like a mail-provider outage, a DB error, a third-party API
        // failure. Those should never show their raw message to the
        // customer, regardless of APP_DEBUG. Laravel's own well-known
        // exceptions (validation, auth, 404/403/etc.) already carry a safe,
        // intentional message, so those are left to render normally.
        $exceptions->render(function (\Throwable $e, \Illuminate\Http\Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $isSafe = $e instanceof \Illuminate\Validation\ValidationException
                || $e instanceof \Illuminate\Auth\AuthenticationException
                || $e instanceof \Illuminate\Auth\Access\AuthorizationException
                || $e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException
                || $e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

            if ($isSafe) {
                return null;
            }

            \Illuminate\Support\Facades\Log::error('Unhandled exception: '.$e->getMessage(), ['exception' => $e]);

            return response()->json([
                'message' => 'Something went wrong on our end. Please try again in a moment.',
            ], 500);
        });
    })
    ->withSchedule(function (\Illuminate\Console\Scheduling\Schedule $schedule): void {
        $schedule->command('wallet:release-pending-earnings')->daily();
        $schedule->command('orders:sync-pending-stripe-payments')->everyFiveMinutes();
        $schedule->command('wallet:settle-missing')->everyFiveMinutes();
        $schedule->command('reviews:send-follow-ups')->dailyAt('01:00');
    })
    ->create();
