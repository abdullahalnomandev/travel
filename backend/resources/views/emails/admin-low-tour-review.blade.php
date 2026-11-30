@component('mail::message')
# Low rating review

@if($admin)
Hi {{ $admin->name }},
@endif

A customer left a **{{ $review->rating }}/5** review on **{{ $tour?->title ?? 'a tour' }}**.

@component('mail::panel')
**Customer:** {{ $review->customer_name ?? 'N/A' }}
**Email:** {{ $review->customer_email ?? 'N/A' }}
@if($review->country)
**Country:** {{ $review->country }}
@endif
**Submitted:** {{ $review->created_at?->format('F j, Y \a\t H:i') ?? 'N/A' }}
@endcomponent

## Comment

> "{{ Str::limit((string) $review->comment, 400) }}"

@component('mail::button', ['url' => \App\Support\FrontendUrl::adminReviews()])
View in admin
@endcomponent

{{ config('app.name') }}
@endcomponent
