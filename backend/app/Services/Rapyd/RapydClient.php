<?php

namespace App\Services\Rapyd;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class RapydClient
{
    public function isConfigured(): bool
    {
        return filled(config('services.rapyd.access_key'))
            && filled(config('services.rapyd.secret_key'));
    }

    /**
     * @return array<string, mixed>
     */
    public function createCheckout(array $body): array
    {
        return $this->request('post', '/v1/checkout', $body);
    }

    /**
     * @return array<string, mixed>
     */
    public function retrieveCheckout(string $checkoutId): array
    {
        return $this->request('get', '/v1/checkout/'.ltrim($checkoutId, '/'), null);
    }

    /**
     * @return array<string, mixed>
     */
    public function retrievePayment(string $paymentId): array
    {
        return $this->request('get', '/v1/payments/'.ltrim($paymentId, '/'), null);
    }

    /**
     * @return array<string, mixed>
     */
    public function cancelPayment(string $paymentId): array
    {
        return $this->request('delete', '/v1/payments/'.ltrim($paymentId, '/'), null);
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function createRefund(array $body): array
    {
        return $this->request('post', '/v1/refunds', $body);
    }

    /**
     * @param  array<string, mixed>|null  $body
     * @return array<string, mixed>
     */
    private function request(string $method, string $path, ?array $body = null): array
    {
        $accessKey = (string) config('services.rapyd.access_key');
        $secretKey = (string) config('services.rapyd.secret_key');
        $baseUrl = rtrim((string) config('services.rapyd.base_url'), '/');

        if ($accessKey === '' || $secretKey === '') {
            throw new RuntimeException('Rapyd is not configured.');
        }

        $salt = bin2hex(random_bytes(8));
        $timestamp = (string) time();
        $idempotency = (string) Str::uuid();
        $bodyString = $body !== null
            ? json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)
            : '';

        $toSign = strtolower($method).$path.$salt.$timestamp.$accessKey.$secretKey.$bodyString;
        // Rapyd: HMAC-SHA256 → hex digest → Base64(hex string), not Base64(raw digest).
        $signature = base64_encode(hash_hmac('sha256', $toSign, $secretKey));

        $url = $baseUrl.$path;

        $response = Http::withHeaders([
            'access_key' => $accessKey,
            'salt' => $salt,
            'timestamp' => $timestamp,
            'signature' => $signature,
            'idempotency' => $idempotency,
            'Content-Type' => 'application/json',
        ])->withBody($bodyString, 'application/json')->send(strtoupper($method), $url);

        $json = $response->json();

        if (! is_array($json)) {
            Log::error('Rapyd invalid JSON response', ['status' => $response->status(), 'body' => $response->body()]);

            throw new RuntimeException('Invalid response from Rapyd.');
        }

        $status = $json['status']['status'] ?? null;

        if (! $response->successful() || ($status !== null && $status !== 'SUCCESS')) {
            Log::error('Rapyd API error', [
                'path' => $path,
                'http_status' => $response->status(),
                'rapyd' => $json['status'] ?? null,
            ]);

            $message = (string) ($json['status']['message'] ?? 'Rapyd request failed.');

            throw new RuntimeException($message !== '' ? $message : 'Rapyd request failed.');
        }

        return $json;
    }
}
