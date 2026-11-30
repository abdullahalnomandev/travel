@extends('emails.partials.base')

@section('title', 'Reply to your message')

@section('content')
<h1 style="margin: 0 0 24px 0; font-size: 20px; font-weight: 700; color: #18181b;">We replied to your message</h1>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi {{ $supportMessage->name }},</p>
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Thank you for contacting {{ $siteName }}. Here is our reply regarding <strong>{{ $supportMessage->subject }}</strong>:</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border-left: 4px solid #18181b; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 15px; line-height: 1.6; color: #3f3f46; white-space: pre-line;">{{ $supportMessage->admin_reply }}</td>
</tr>
</table>

<p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.5px;">Your original message</p>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 14px; line-height: 1.6; color: #71717a; white-space: pre-line;">{{ $supportMessage->message }}</td>
</tr>
</table>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">If you have more questions, simply reply to this email or contact us again through our website.</p>

@if($businessEmail || $businessPhone)
<p style="margin: 0; font-size: 13px; color: #a1a1aa;">
@if($businessEmail)Email: {{ $businessEmail }}<br>@endif
@if($businessPhone)Phone: {{ $businessPhone }}@endif
</p>
@endif
@endsection
