<?php

namespace App\Support;

use Illuminate\Support\Facades\Log;

/** Local dev: mirror important logs to `php artisan serve` stderr. */
final class LocalConsoleTrace
{
    /**
     * @param  array<string, mixed>  $context
     */
    public static function info(string $message, array $context = []): void
    {
        Log::info($message, $context);

        if (! app()->environment('local')) {
            return;
        }

        $line = $message;
        if ($context !== []) {
            $encoded = json_encode($context, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
            $line .= $encoded !== false ? ' '.$encoded : '';
        }

        @fwrite(STDERR, '[Rapyd] '.$line.PHP_EOL);
    }
}
