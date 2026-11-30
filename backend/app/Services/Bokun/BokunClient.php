<?php

namespace App\Services\Bokun;

use App\Models\BokunAccount;
use App\Models\BokunSetting;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class BokunClient
{
    public function __construct(
        private readonly string $accessKey,
        private readonly string $secretKey,
        private readonly string $currency = 'USD',
        private readonly string $lang = 'EN',
    ) {}

    public static function forSettings(BokunSetting $settings): self
    {
        if (! $settings->hasCredentials()) {
            throw new BokunException('Bókun API credentials are not configured.');
        }

        return new self(
            $settings->access_key,
            $settings->secret_key,
            $settings->currency ?: config('services.bokun.currency', 'USD'),
            config('services.bokun.lang', 'EN'),
        );
    }

    public static function forAccount(BokunAccount $account): self
    {
        if (! $account->hasCredentials()) {
            throw new BokunException('Bókun API credentials are not configured for this account.');
        }

        return new self(
            $account->access_key,
            $account->secret_key,
            $account->currency ?: config('services.bokun.currency', 'USD'),
            config('services.bokun.lang', 'EN'),
        );
    }

    public function searchActivities(int $page = 1, int $pageSize = 50): array
    {
        return $this->request('POST', '/activity.json/search', [
            'page' => $page,
            'pageSize' => $pageSize,
        ]);
    }

    public function getActivity(int|string $id): array
    {
        return $this->request('GET', '/activity.json/'.$id);
    }

    public function getAvailabilities(int|string $id, string $start, string $end, ?int $timeoutSeconds = null): array
    {
        $result = $this->request('GET', '/activity.json/'.$id.'/availabilities', null, [
            'start' => $start,
            'end' => $end,
        ], $timeoutSeconds);

        return array_is_list($result) ? $result : ($result['availabilities'] ?? $result['items'] ?? []);
    }

    public function getPriceList(int|string $id, string $start, string $end): array
    {
        return $this->request('GET', '/activity.json/'.$id.'/price-list', null, [
            'start' => $start,
            'end' => $end,
        ]);
    }

    public function getPickupPlaces(int|string $id): array
    {
        $result = $this->request('GET', '/activity.json/'.$id.'/pickup-places');

        return [
            'pickupPlaces' => $result['pickupPlaces'] ?? $result['places'] ?? (array_is_list($result) ? $result : []),
            'dropoffPlaces' => $result['dropoffPlaces'] ?? [],
        ];
    }

    public function checkoutOptions(array $bookingRequest): array
    {
        return $this->request('POST', '/checkout.json/options/booking-request', $bookingRequest);
    }

    public function submitCheckout(array $payload): array
    {
        return $this->request('POST', '/checkout.json/submit', $payload);
    }

    public function confirmReserved(string $confirmationCode, array $body): array
    {
        return $this->request('POST', '/checkout.json/confirm-reserved/'.$confirmationCode, $body);
    }

    public function abortReserved(string $confirmationCode): array
    {
        return $this->request('POST', '/booking.json/'.$confirmationCode.'/abort-reserved');
    }

    public function getBooking(string $confirmationCode): array
    {
        return $this->request('GET', '/booking.json/booking/'.$confirmationCode);
    }

    /**
     * @param  list<array<string, mixed>>  $actions
     */
    public function editBooking(array $actions): array
    {
        return $this->request('POST', '/booking.json/edit', $actions);
    }

    public function ping(): array
    {
        return $this->searchActivities(1, 1);
    }

    private function request(string $method, string $path, ?array $body = null, array $extraQuery = [], ?int $timeoutSeconds = null): array
    {
        $query = array_merge([
            'lang' => $this->lang,
            'currency' => strtoupper($this->currency),
        ], $extraQuery);

        $pathWithQuery = $path.'?'.http_build_query($query);
        $date = gmdate('Y-m-d H:i:s');
        $signature = $this->signature($date, strtoupper($method), $pathWithQuery);
        $url = rtrim((string) config('services.bokun.base_url'), '/').$pathWithQuery;
        $started = microtime(true);
        $encodedBody = $body === null ? null : $this->encodeJson($body);

        Log::info('[bokun-sync] HTTP request', [
            'method' => strtoupper($method),
            'path' => $path,
            'query' => $query,
        ]);

        try {
            $pending = Http::timeout($timeoutSeconds ?? 45)
                ->acceptJson()
                ->withHeaders([
                    'X-Bokun-Date' => $date,
                    'X-Bokun-AccessKey' => $this->accessKey,
                    'X-Bokun-Signature' => $signature,
                ]);

            if ($encodedBody !== null) {
                $pending = $pending->withBody($encodedBody, 'application/json');
            }

            $response = strtoupper($method) === 'GET'
                ? $pending->get($url)
                : $pending->send($method, $url);

            $parsed = $this->parseResponse($response);

            Log::info('[bokun-sync] HTTP response', [
                'method' => strtoupper($method),
                'path' => $path,
                'status' => $response->status(),
                'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
                'body_keys' => array_keys($parsed),
            ]);

            return $parsed;
        } catch (\Throwable $e) {
            Log::error('[bokun-sync] HTTP request failed', [
                'method' => strtoupper($method),
                'path' => $path,
                'error' => $e->getMessage(),
                'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
                'request_body' => $encodedBody === null ? null : Str::limit($encodedBody, 2000),
            ]);

            throw $e;
        }
    }

    private function encodeJson(array $body): string
    {
        return json_encode(
            $this->withoutNulls($body),
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
        );
    }

    private function withoutNulls(array $data): array
    {
        $clean = [];
        $isList = array_is_list($data);

        foreach ($data as $key => $value) {
            if ($value === null) {
                continue;
            }

            if (is_array($value)) {
                $value = $this->withoutNulls($value);
            }

            $clean[$isList ? count($clean) : $key] = $value;
        }

        return $clean;
    }

    private function signature(string $date, string $method, string $pathWithQuery): string
    {
        $raw = $date.$this->accessKey.$method.$pathWithQuery;

        return base64_encode(hash_hmac('sha1', $raw, $this->secretKey, true));
    }

    private function parseResponse(Response $response): array
    {
        $json = $response->json();

        if ($response->status() === 429) {
            $retryAfter = (int) $response->header('Retry-After', 5);
            throw new BokunException(
                'Bókun rate limit reached. Retry after '.$retryAfter.' seconds.',
                429,
                $json
            );
        }

        if ($response->failed()) {
            $message = $this->extractErrorMessage($json) ?: 'Bókun API request failed (HTTP '.$response->status().').';

            Log::warning('[bokun-sync] HTTP error body', [
                'status' => $response->status(),
                'message' => $message,
                'field_errors' => is_array($json) ? ($json['fields']['errors'] ?? null) : null,
            ]);

            throw new BokunException($message, $response->status(), $json);
        }

        if ($json === null) {
            return [];
        }

        return is_array($json) ? $json : ['value' => $json];
    }

    private function extractErrorMessage(mixed $json): ?string
    {
        if (! is_array($json)) {
            return null;
        }

        $message = null;

        foreach (['message', 'error', 'errorMessage', 'error_message'] as $key) {
            if (! empty($json[$key]) && is_string($json[$key])) {
                $message = $json[$key];
                break;
            }
        }

        if ($message === null && ! empty($json['errors']) && is_array($json['errors'])) {
            $first = $json['errors'][0] ?? null;
            if (is_string($first)) {
                $message = $first;
            } elseif (is_array($first) && ! empty($first['message'])) {
                $message = (string) $first['message'];
            }
        }

        $fieldErrors = self::fieldErrorSummaries($json);

        if ($fieldErrors !== []) {
            $details = implode('; ', $fieldErrors);

            return $message ? $message.' ('.$details.')' : $details;
        }

        return $message;
    }

    /**
     * @return list<string>
     */
    public static function fieldErrorSummaries(mixed $json): array
    {
        if (! is_array($json)) {
            return [];
        }

        $errors = $json['fields']['errors'] ?? [];

        if (! is_array($errors)) {
            return [];
        }

        $summaries = [];

        foreach ($errors as $error) {
            if (! is_array($error)) {
                continue;
            }

            $id = (string) ($error['questionId'] ?? '');
            $path = (string) ($error['path'] ?? '');
            $message = (string) ($error['message'] ?? $error['reason'] ?? '');
            $label = self::questionLabel($id !== '' ? $id : $path);

            if ($label === '' && $message === '') {
                continue;
            }

            $summaries[] = $label !== '' && $message !== ''
                ? $label.': '.$message
                : ($message !== '' ? $message : $label);
        }

        return $summaries;
    }

    private static function questionLabel(string $id): string
    {
        $id = ltrim($id, '/');

        return match ($id) {
            'phoneNumber', 'phone', 'mainContactDetails/3' => 'Phone number',
            'firstName' => 'First name',
            'lastName' => 'Last name',
            'email' => 'Email',
            'nationality' => 'Nationality',
            'language' => 'Language',
            'dateOfBirth' => 'Date of birth',
            'passportId' => 'Passport number',
            'passportExpiry' => 'Passport expiry',
            'personalIdNumber' => 'Personal ID',
            'address' => 'Address',
            'gender' => 'Gender',
            'organization' => 'Organization',
            'title' => 'Title',
            default => $id,
        };
    }
}
