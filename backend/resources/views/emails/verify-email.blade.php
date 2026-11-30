@extends('emails.partials.base')

@section('title', $isWelcome ? 'Welcome' : 'Verify your email')

@section('content')
<h1 style="margin: 0 0 24px 0; font-size: 20px; font-weight: 700; color: #18181b;">{{ $isWelcome ? 'Welcome to Best in Rome Tour' : 'Verify your email address' }}</h1>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hello {{ $user->name }},</p>

@if ($isWelcome)
<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Your {{ $user->role === 'vendor' ? 'vendor ' : '' }}account has been created. Please verify your email address to continue.</p>
@if ($user->role === 'vendor')
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">After you verify this email, you can apply for vendor account verification from your dashboard.</p>
@endif
@else
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Please verify your email address to continue using your account.</p>
@endif

<table cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom: 20px;">
<tr>
<td>
<a href="{{ $verifyUrl }}" style="display: inline-block; padding: 11px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 6px;">Verify email address</a>
</td>
</tr>
</table>

<p style="margin: 0 0 8px 0; font-size: 13px; color: #a1a1aa;">This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>
<p style="margin: 0; font-size: 12px; color: #c4c4c8; word-break: break-all;">{{ $verifyUrl }}</p>
@endsection
