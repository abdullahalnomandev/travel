<?php

namespace App\Services;

use App\Mail\VerifyEmailMail;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EmailVerificationService
{
    public const TOKEN_TTL_HOURS = 24;

    public function sendWelcome(User $user): string
    {
        return $this->send($user, isWelcome: true);
    }

    public function resend(User $user): string
    {
        if ($user->hasVerifiedEmail()) {
            throw ValidationException::withMessages([
                'email' => ['Your email address is already verified.'],
            ]);
        }

        return $this->send($user, isWelcome: false);
    }

    public function verify(string $email, string $token): User
    {
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'token' => ['Invalid or expired verification link.'],
            ]);
        }

        if ($user->hasVerifiedEmail()) {
            return $user;
        }

        $record = DB::table('email_verification_tokens')
            ->where('email', $user->email)
            ->first();

        if (! $record || ! Hash::check($token, $record->token)) {
            throw ValidationException::withMessages([
                'token' => ['Invalid or expired verification link.'],
            ]);
        }

        $createdAt = Carbon::parse($record->created_at);

        if ($createdAt->addHours(self::TOKEN_TTL_HOURS)->isPast()) {
            DB::table('email_verification_tokens')->where('email', $user->email)->delete();

            throw ValidationException::withMessages([
                'token' => ['This verification link has expired. Please request a new one.'],
            ]);
        }

        $user->forceFill(['email_verified_at' => now()])->save();

        DB::table('email_verification_tokens')->where('email', $user->email)->delete();

        return $user->fresh();
    }

    public function send(User $user, bool $isWelcome = false): string
    {
        $plain = Str::random(64);

        DB::table('email_verification_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($plain),
                'created_at' => now(),
            ]
        );

        $verifyUrl = $this->frontendUrl('/verify-email').'?'.http_build_query([
            'email' => $user->email,
            'token' => $plain,
        ]);

        Mail::to($user->email)->send(new VerifyEmailMail($user, $verifyUrl, $isWelcome));

        return $verifyUrl;
    }

    private function frontendUrl(string $path = ''): string
    {
        return rtrim((string) config('services.frontend.url'), '/').'/'.ltrim($path, '/');
    }
}
