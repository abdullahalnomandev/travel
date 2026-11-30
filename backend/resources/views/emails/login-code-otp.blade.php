@extends('emails.partials.base')

@section('title', 'Sign-in code')

@php
$badgeBg = '#f4f4f5'; $badgeBorder = '#e4e4e7'; $badgeColor = '#18181b';
@endphp

@section('badge')
&#128272; Sign-in code
@endsection

@section('content')
<h1 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #18181b;">Sign in to your account</h1>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hello,</p>
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Use the code below to sign in. It expires in <strong>15 minutes</strong>.</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom: 24px;">
<tr>
<td align="center" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; padding: 24px;">
<span style="font-size: 32px; font-weight: 700; letter-spacing: 10px; color: #18181b; font-family: 'SFMono-Regular', Consolas, monospace;">{{ $otp }}</span>
</td>
</tr>
</table>

<p style="margin: 0; font-size: 13px; line-height: 1.6; color: #a1a1aa;">If you didn't request this code, you can ignore this email. Someone may have entered your email by mistake.</p>
@endsection
