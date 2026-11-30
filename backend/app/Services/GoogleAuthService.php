<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GoogleAuthService
{
    public const SIGNUP_CACHE_PREFIX = 'google_signup:';

    /**
     * Exchange a Google Identity Services popup auth code for a verified profile.
     *
     * @return array{google_id: string, email: string, name: string, email_verified: bool, picture: string|null}
     */
    public function profileFromAuthorizationCode(string $code): array
    {
        $clientId = (string) config('services.google.client_id');
        $clientSecret = (string) config('services.google.client_secret');

        if ($clientId === '' || $clientSecret === '') {
            throw ValidationException::withMessages([
                'code' => ['Google sign-in is not configured.'],
            ]);
        }

        $tokenResponse = Http::timeout(15)->asForm()->acceptJson()->post(
            'https://oauth2.googleapis.com/token',
            [
                'code' => $code,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                // Required by Google Identity Services popup UX.
                'redirect_uri' => 'postmessage',
                'grant_type' => 'authorization_code',
            ],
        );

        if (! $tokenResponse->successful()) {
            throw ValidationException::withMessages([
                'code' => ['Google sign-in failed. Please try again.'],
            ]);
        }

        $tokens = $tokenResponse->json();
        $idToken = is_array($tokens) ? (string) ($tokens['id_token'] ?? '') : '';

        if ($idToken === '') {
            throw ValidationException::withMessages([
                'code' => ['Google sign-in failed. Please try again.'],
            ]);
        }

        return $this->verifyIdToken($idToken);
    }

    /**
     * @return array{google_id: string, email: string, name: string, email_verified: bool, picture: string|null}
     */
    public function verifyIdToken(string $idToken): array
    {
        $clientId = (string) config('services.google.client_id');

        if ($clientId === '') {
            throw ValidationException::withMessages([
                'id_token' => ['Google sign-in is not configured.'],
            ]);
        }

        $response = Http::timeout(10)->acceptJson()->get(
            'https://oauth2.googleapis.com/tokeninfo',
            ['id_token' => $idToken],
        );

        if (! $response->successful()) {
            throw ValidationException::withMessages([
                'id_token' => ['Google sign-in failed. Please try again.'],
            ]);
        }

        $payload = $response->json();

        if (! is_array($payload)) {
            throw ValidationException::withMessages([
                'id_token' => ['Google sign-in failed. Please try again.'],
            ]);
        }

        $aud = (string) ($payload['aud'] ?? '');
        $iss = (string) ($payload['iss'] ?? '');
        $sub = (string) ($payload['sub'] ?? '');
        $email = strtolower(trim((string) ($payload['email'] ?? '')));

        if ($aud !== $clientId) {
            throw ValidationException::withMessages([
                'id_token' => ['Google sign-in audience mismatch.'],
            ]);
        }

        if (! in_array($iss, ['accounts.google.com', 'https://accounts.google.com'], true)) {
            throw ValidationException::withMessages([
                'id_token' => ['Invalid Google token issuer.'],
            ]);
        }

        if ($sub === '' || $email === '') {
            throw ValidationException::withMessages([
                'id_token' => ['Google account is missing required profile details.'],
            ]);
        }

        if (($payload['email_verified'] ?? 'false') !== 'true' && ($payload['email_verified'] ?? false) !== true) {
            throw ValidationException::withMessages([
                'id_token' => ['Please use a verified Google email address.'],
            ]);
        }

        return [
            'google_id' => $sub,
            'email' => $email,
            'name' => trim((string) ($payload['name'] ?? '')) ?: Str::before($email, '@'),
            'email_verified' => true,
            'picture' => isset($payload['picture']) ? (string) $payload['picture'] : null,
        ];
    }

    /**
     * @param  array{google_id: string, email: string, name: string}  $profile
     */
    public function issueSignupToken(array $profile): string
    {
        $token = Str::random(64);

        Cache::put(self::SIGNUP_CACHE_PREFIX.$token, [
            'google_id' => $profile['google_id'],
            'email' => $profile['email'],
            'name' => $profile['name'],
        ], now()->addMinutes(30));

        return $token;
    }

    /**
     * @return array{google_id: string, email: string, name: string}|null
     */
    public function consumeSignupToken(string $token): ?array
    {
        $key = self::SIGNUP_CACHE_PREFIX.$token;
        $payload = Cache::pull($key);

        if (! is_array($payload)) {
            return null;
        }

        if (
            empty($payload['google_id'])
            || empty($payload['email'])
            || empty($payload['name'])
        ) {
            return null;
        }

        return [
            'google_id' => (string) $payload['google_id'],
            'email' => strtolower(trim((string) $payload['email'])),
            'name' => (string) $payload['name'],
        ];
    }
}
