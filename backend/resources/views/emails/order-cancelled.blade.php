@extends('emails.partials.base')

@section('title', 'Cancellation Received')

@php
$badgeBg = '#eff6ff'; $badgeBorder = '#dbeafe'; $badgeColor = '#1d4ed8';
@endphp

@section('badge')
&#8635; Cancellation request received
@endsection

@section('content')
<h1 style="margin: 0 0 4px 0; font-size: 20px; font-weight: 700; color: #18181b;">Your cancellation request has been received</h1>
<p style="margin: 0 0 24px 0; font-size: 13px; color: #a1a1aa;">Order #{{ $order->order_number }}</p>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi {{ $order->customer_name }},</p>
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">We've received your request to cancel <strong>{{ $order->tour_title }}</strong>. Our team will review it shortly.</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #eff6ff; border-left: 4px solid #1d4ed8; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 14px; color: #1d4ed8;">
Once approved, your refund will be processed within <strong>{{ $refundHours }} hours</strong>.
</td>
</tr>
</table>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border-left: 4px solid #18181b; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 20px 24px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="font-size: 14px;">
<tr>
<td style="padding: 6px 0; color: #a1a1aa; width: 130px;">Order ID</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->order_number }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Tour</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->tour_title }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Date</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->tour_date->format('l, F j, Y') }}</td>
</tr>
<tr>
<td style="padding: 10px 0 0 0; color: #a1a1aa; border-top: 1px solid #e4e4e7;">Amount paid</td>
<td style="padding: 10px 0 0 0; color: #18181b; font-weight: 700; text-align: right; border-top: 1px solid #e4e4e7;">{{ number_format($order->total_amount / 100, 2) }} {{ $order->currency }}</td>
</tr>
</table>
</td>
</tr>
</table>

<table cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom: 8px;">
<tr>
<td>
<a href="{{ $trackingUrl }}" style="display: inline-block; padding: 11px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 6px;">Track your order</a>
</td>
</tr>
</table>
<p style="margin: 0 0 24px 0; font-size: 12px; color: #a1a1aa; word-break: break-all;">Or copy this link: <a href="{{ $trackingUrl }}" style="color: #71717a;">{{ $trackingUrl }}</a></p>

<p style="margin: 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">If you have any questions, just reply to this email.<br>Best in Rome Tour</p>
@endsection
