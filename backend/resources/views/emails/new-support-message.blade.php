@extends('emails.partials.base')

@section('title', 'New Support Message')

@section('content')
<h1 style="margin: 0 0 4px 0; font-size: 20px; font-weight: 700; color: #18181b;">New support message</h1>
<p style="margin: 0 0 24px 0; font-size: 13px; color: #a1a1aa;">Submitted via the contact form</p>

<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;"><strong>{{ $supportMessage->name }}</strong> sent a message through the contact form.</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border-left: 4px solid #18181b; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 20px 24px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="font-size: 14px;">
<tr>
<td style="padding: 6px 0; color: #a1a1aa; width: 110px;">Email</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $supportMessage->email }}</td>
</tr>
@if($supportMessage->phone)
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Phone</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $supportMessage->phone }}</td>
</tr>
@endif
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Subject</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $supportMessage->subject }}</td>
</tr>
</table>
</td>
</tr>
</table>

<p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.5px;">Message</p>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 14px; line-height: 1.6; color: #3f3f46; white-space: pre-line;">{{ $supportMessage->message }}</td>
</tr>
</table>

<table cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td>
<a href="{{ $adminMessagesUrl }}" style="display: inline-block; padding: 11px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 6px;">View in admin dashboard</a>
</td>
</tr>
</table>
@endsection
