@extends('emails.partials.base')

@section('title', 'Password Reset Code')

@php
$badgeBg = '#eff6ff'; $badgeBorder = '#dbeafe'; $badgeColor = '#1d4ed8';
@endphp

@section('badge')
&#128274; Password reset requested
@endsection

@section('content')
<h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #18181b;">Reset your password</h1>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hello,</p>
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Use the verification code below to reset your password. This code expires in <strong>60 minutes</strong>.</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom: 24px;">
<tr>
<td align="center" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; padding: 24px;">
<span style="font-size: 32px; font-weight: 700; letter-spacing: 10px; color: #18181b; font-family: 'SFMono-Regular', Consolas, monospace;">{{ $otp }}</span>
</td>
</tr>
</table>

<p style="margin: 0; font-size: 13px; line-height: 1.6; color: #a1a1aa;">If you didn't request a password reset, you can safely ignore this email — your password will not be changed. For your security, we never include a reset link in this email; enter the code directly in the app.</p>
@endsection
