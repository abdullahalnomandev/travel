<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\LogsActivity;
use App\Mail\LoginCodeOtpMail;
use App\Mail\PasswordResetOtpMail;
use App\Mail\WelcomeMail;
use App\Mail\NewCustomerRegistrationMail;
use App\Mail\NewVendorRegistrationMail;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\EmailNotificationService;
use App\Support\AdminNotificationRecipients;
use App\Services\EmailVerificationService;
use App\Services\GoogleAuthService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    use LogsActivity;

    public function __construct(
        private readonly NotificationService $notifications,
        private readonly EmailVerificationService $emailVerification,
        private readonly EmailNotificationService $emailNotification,
        private readonly GoogleAuthService $googleAuth,
    ) {}

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()->toAuthArray(),
        ]);
    }

    public function register(Request $request): JsonResponse{
        $validator = validator(
            $request->all(),
            [
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
                'password' => ['required', 'string', 'min:8'],
                'address' => ['nullable', 'string', 'max:500'],
                'phone' => ['nullable', 'string', 'max:30'],
                'google_signup_token' => ['sometimes', 'nullable', 'string', 'max:128'],
            ],
            [
                'email.unique' => 'This email is already registered. Please log in.',
            ],
        );

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $googleProfile = null;

        if (! empty($data['google_signup_token'])) {
            $googleProfile = $this->googleAuth->consumeSignupToken($data['google_signup_token']);

            if (! $googleProfile) {
                return response()->json([
                    'message' => 'Google sign-up session expired. Please continue with Google again.',
                    'errors' => [
                        'google_signup_token' => ['Google sign-up session expired. Please continue with Google again.'],
                    ],
                ], 422);
            }

            if (strtolower(trim($data['email'])) !== $googleProfile['email']) {
                return response()->json([
                    'message' => 'Email must match your Google account.',
                    'errors' => [
                        'email' => ['Email must match your Google account.'],
                    ],
                ], 422);
            }
        }

        $user = User::create([
            'name' => $data['name'],
            'email' => trim($data['email']),
            'password' => $data['password'],
            'address' => $data['address'] ?? null,
            'phone' => $data['phone'] ?? null,
            'role' => 'user',
            'google_id' => $googleProfile['google_id'] ?? null,
            'email_verified_at' => $googleProfile ? now() : null,
        ]);

        $token = $this->issueAuthToken($user);

        try {
            $this->notifications->userRegistered($user);

            if ($this->emailNotification->shouldSendWelcomeEmail($user)) {
                Mail::to($user->email)->send(new WelcomeMail($user));
            }

            if ($this->emailNotification->shouldSendNewCustomerRegistrationEmail()) {
                $this->emailNotification->sendToAdmin(
                    'new_customer_registration',
                    fn (?User $admin) => new NewCustomerRegistrationMail(
                        $admin ?? AdminNotificationRecipients::primaryAdminUser() ?? $user,
                        $user,
                    ),
                );
            }
        } catch (\Throwable $e) {
            report($e);
        }

        $debugVerifyUrl = null;

        try {
            $debugVerifyUrl = $this->emailVerification->sendWelcome($user);
        } catch (\Throwable $e) {
            report($e);
        }

        try {
            $this->activityLog()->log(
                $user,
                ActivityLog::MODULE_AUTH,
                ActivityLog::ACTION_REGISTERED,
                'Registered a new customer account',
                $request,
                ['email' => $user->email],
                User::class,
                $user->id,
            );
        } catch (\Throwable $e) {
            report($e);
        }

        return response()->json([
            'message' => 'Registration successful.',
            'token' => $token,
            'user' => $user->toAuthArray(),
            'debug_verify_url' => $debugVerifyUrl,
        ], 201);
    }

    public function google(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required_without:id_token', 'nullable', 'string'],
            'id_token' => ['required_without:code', 'nullable', 'string'],
        ]);

        $profile = ! empty($data['code'])
            ? $this->googleAuth->profileFromAuthorizationCode($data['code'])
            : $this->googleAuth->verifyIdToken((string) $data['id_token']);

        $user = User::query()
            ->where('google_id', $profile['google_id'])
            ->first()
            ?? User::query()->where('email', $profile['email'])->first();

        $isNewUser = false;

        if (! $user) {
            $isNewUser = true;

            $user = User::create([
                'name' => $profile['name'],
                'email' => $profile['email'],
                'google_id' => $profile['google_id'],
                'password' => Str::password(32),
                'role' => 'user',
                'email_verified_at' => now(),
            ]);

            try {
                $this->notifications->userRegistered($user);

                if ($this->emailNotification->shouldSendWelcomeEmail($user)) {
                    Mail::to($user->email)->send(new WelcomeMail($user));
                }

                if ($this->emailNotification->shouldSendNewCustomerRegistrationEmail()) {
                    $this->emailNotification->sendToAdmin(
                        'new_customer_registration',
                        fn (?User $admin) => new NewCustomerRegistrationMail(
                            $admin ?? AdminNotificationRecipients::primaryAdminUser() ?? $user,
                            $user,
                        ),
                    );
                }
            } catch (\Throwable $e) {
                report($e);
            }

            try {
                $this->activityLog()->log(
                    $user,
                    ActivityLog::MODULE_AUTH,
                    ActivityLog::ACTION_REGISTERED,
                    'Registered a new customer account with Google',
                    $request,
                    ['email' => $user->email, 'provider' => 'google'],
                    User::class,
                    $user->id,
                );
            } catch (\Throwable $e) {
                report($e);
            }
        } else {
            if ($user->status === 'Blocked') {
                return response()->json([
                    'message' => 'Your account has been blocked. Please contact support.',
                ], 422);
            }

            $updates = [];

            if (! $user->google_id) {
                $updates['google_id'] = $profile['google_id'];
            }

            if (! $user->email_verified_at && $profile['email_verified']) {
                $updates['email_verified_at'] = now();
            }

            if ($updates !== []) {
                $user->update($updates);
            }

            try {
                $this->activityLog()->log(
                    $user,
                    ActivityLog::MODULE_AUTH,
                    ActivityLog::ACTION_LOGIN,
                    'Signed in with Google',
                    $request,
                    ['role' => $user->role, 'provider' => 'google'],
                    User::class,
                    $user->id,
                );
            } catch (\Throwable $e) {
                report($e);
            }
        }

        $token = $this->issueAuthToken($user->fresh());

        return response()->json([
            'status' => 'authenticated',
            'message' => $isNewUser
                ? 'Account created with Google.'
                : 'Signed in with Google.',
            'user' => $user->fresh()->toAuthArray(),
            'token' => $token,
        ], $isNewUser ? 201 : 200);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = trim($credentials['email']);
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            return response()->json([
                'message' => 'No account found with this email. Please sign up.',
                'errors' => [
                    'email' => ['No account found with this email. Please sign up.'],
                ],
            ], 422);
        }

        if (! $this->passwordMatches($user, $credentials['password'])) {
            return $this->invalidCredentialsResponse();
        }

        if ($user->status === 'Blocked') {
            return response()->json([
                'message' => 'Your account has been blocked. Please contact support.',
            ], 422);
        }

        $token = $this->issueAuthToken($user);

        try {
            $this->activityLog()->log(
                $user,
                ActivityLog::MODULE_AUTH,
                ActivityLog::ACTION_LOGIN,
                'Signed in to the platform',
                $request,
                ['role' => $user->role],
                User::class,
                $user->id,
            );
        } catch (\Throwable $e) {
            report($e);
        }

        return response()->json([
            'message' => 'Logged in successfully',
            'user' => $user->toAuthArray(),
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully',
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => $user->fresh()->toAuthArray(),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect',
                'errors' => [
                    'current_password' => ['Current password is incorrect'],
                ],
            ], 422);
        }

        $updates = ['password' => $data['password']];

        $user->update($updates);

        return response()->json([
            'message' => 'Password updated successfully',
        ]);
    }

    public function destroyAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            $user->delete();
        });

        return response()->json([
            'message' => 'Account deleted successfully',
        ]);
    }

    public function requestLoginCode(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();

        if (! $user) {
            return response()->json([
                'message' => 'No account found with this email. Please sign up.',
                'errors' => [
                    'email' => ['No account found with this email. Please sign up.'],
                ],
            ], 422);
        }

        if ($user->status === 'Blocked') {
            return response()->json([
                'message' => 'Your account has been blocked. Please contact support.',
            ], 422);
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        Cache::put(
            $this->loginCodeCacheKey($data['email']),
            Hash::make($otp),
            now()->addMinutes(15),
        );

        try {
            Mail::to($user->email)->send(new LoginCodeOtpMail($otp));
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Unable to send sign-in code right now. Please try again shortly.',
            ], 503);
        }

        $response = ['message' => 'We sent a sign-in code to your email.'];

        if (config('app.debug')) {
            $response['debug_otp'] = $otp;
        }

        return response()->json($response);
    }

    public function verifyLoginCode(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'string', 'size:6'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();

        if (! $user) {
            return response()->json([
                'message' => 'Invalid or expired sign-in code.',
                'errors' => [
                    'code' => ['Invalid or expired sign-in code.'],
                ],
            ], 422);
        }

        $hashed = Cache::get($this->loginCodeCacheKey($data['email']));

        if (! $hashed || ! Hash::check($data['code'], $hashed)) {
            return response()->json([
                'message' => 'Invalid or expired sign-in code.',
                'errors' => [
                    'code' => ['Invalid or expired sign-in code.'],
                ],
            ], 422);
        }

        Cache::forget($this->loginCodeCacheKey($data['email']));

        $token = $this->issueAuthToken($user);

        $this->activityLog()->log(
            $user,
            ActivityLog::MODULE_AUTH,
            ActivityLog::ACTION_LOGIN,
            'Signed in with email code',
            $request,
            ['role' => $user->role],
            User::class,
            $user->id,
        );

        return response()->json([
            'message' => 'Logged in successfully',
            'user' => $user->toAuthArray(),
            'token' => $token,
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::query()->where('email', $data['email'])->first();

        $message = 'If that email exists, a reset code has been sent.';

        if (! $user) {
            return response()->json(['message' => $message]);
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        Mail::to($user->email)->send(new PasswordResetOtpMail($otp));

        $response = ['message' => $message];

        if (config('app.debug')) {
            $response['debug_otp'] = $otp;
        }

        return response()->json($response);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $data['email'])
            ->first();

        if (! $record || ! Hash::check($data['otp'], $record->token)) {
            return response()->json([
                'message' => 'Invalid or expired reset code.',
                'errors' => [
                    'otp' => ['Invalid or expired reset code.'],
                ],
            ], 422);
        }

        if (now()->diffInMinutes($record->created_at) > 60) {
            DB::table('password_reset_tokens')->where('email', $data['email'])->delete();

            return response()->json([
                'message' => 'Reset code has expired.',
                'errors' => [
                    'otp' => ['Reset code has expired.'],
                ],
            ], 422);
        }

        $user = User::query()->where('email', $data['email'])->first();

        if (! $user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $user->update(['password' => $data['password']]);
        $user->tokens()->delete();

        DB::table('password_reset_tokens')->where('email', $data['email'])->delete();

        return response()->json([
            'message' => 'Password reset successfully. Please log in.',
        ]);
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
        ]);

        $user = $this->emailVerification->verify($data['email'], $data['token']);

        return response()->json([
            'message' => 'Email verified successfully.',
            'user' => $user->toAuthArray(),
        ]);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();
        $verifyUrl = $this->emailVerification->resend($user);

        $response = [
            'message' => 'Verification email sent. Please check your inbox.',
        ];

        if (config('app.debug')) {
            $response['debug_verify_url'] = $verifyUrl;
        }

        return response()->json($response);
    }

    private function issueAuthToken(User $user): string
    {
        $minutes = config('sanctum.expiration');
        $expiresAt = $minutes ? now()->addMinutes((int) $minutes) : null;

        return $user->createToken('auth_token', ['*'], $expiresAt)->plainTextToken;
    }

    private function invalidCredentialsResponse(): JsonResponse
    {
        return response()->json([
            'message' => 'Invalid email or password.',
            'errors' => [
                'email' => ['Invalid email or password.'],
            ],
        ], 422);
    }

    private function passwordMatches(User $user, string $password): bool
    {
        if (! is_string($user->password) || $user->password === '') {
            return false;
        }

        try {
            return Hash::check($password, $user->password);
        } catch (\Throwable) {
            return false;
        }
    }

    private function loginCodeCacheKey(string $email): string
    {
        return 'login_code:'.strtolower(trim($email));
    }
}
