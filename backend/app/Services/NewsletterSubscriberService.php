<?php

namespace App\Services;

use App\Models\NewsletterSubscriber;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

class NewsletterSubscriberService
{
    public function paginate(array $filters = [], int $perPage = 20): LengthAwarePaginator
    {
        return NewsletterSubscriber::query()
            ->with('user:id,name,email')
            ->when(! empty($filters['search']), function ($query) use ($filters) {
                $like = '%'.trim($filters['search']).'%';
                $query->where('email', 'like', $like);
            })
            ->latest('subscribed_at')
            ->paginate($perPage);
    }

    public function stats(): array
    {
        return [
            'total' => NewsletterSubscriber::query()->count(),
            'this_month' => NewsletterSubscriber::query()
                ->where('subscribed_at', '>=', now()->startOfMonth())
                ->count(),
        ];
    }

    public function subscribe(string $email, ?int $userId = null, string $source = 'website'): NewsletterSubscriber
    {
        $normalizedEmail = strtolower(trim($email));
        $source = trim($source) !== '' ? trim($source) : 'website';

        $existing = NewsletterSubscriber::query()
            ->whereRaw('LOWER(email) = ?', [$normalizedEmail])
            ->first();

        if ($existing) {
            throw ValidationException::withMessages([
                'email' => ['This email is already subscribed to our newsletter.'],
            ]);
        }

        try {
            return NewsletterSubscriber::query()->create([
                'email' => $normalizedEmail,
                'user_id' => $userId,
                'source' => $source,
                'subscribed_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => ['This email is already subscribed to our newsletter.'],
            ]);
        }
    }

    public function delete(NewsletterSubscriber $subscriber): void
    {
        $subscriber->delete();
    }
}
