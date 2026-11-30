<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Booking Confirmed</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5; color: #3f3f46;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #f4f4f5; margin: 0; padding: 32px 16px;">
<tr>
<td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden;">

<tr>
<td style="padding: 24px 32px; border-bottom: 1px solid #f0f0f1;">
<span style="font-size: 17px; font-weight: 700; color: #18181b; letter-spacing: -0.2px;">Nordova Travel ehf.</span>
</td>
</tr>

<tr>
<td style="padding: 16px 32px; background-color: #f0fdf4; border-bottom: 1px solid #dcfce7;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td style="font-size: 14px; font-weight: 600; color: #15803d;">
&#10003; Booking confirmed
</td>
</tr>
</table>
</td>
</tr>

<tr>
<td style="padding: 32px;">
<h1 style="margin: 0 0 4px 0; font-size: 20px; font-weight: 700; color: #18181b;">Your booking is confirmed</h1>
<p style="margin: 0 0 24px 0; font-size: 13px; color: #a1a1aa;">Order #{{ $order->order_number }}</p>

<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Hi {{ $order->customer_name }},</p>
<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">Thank you for your purchase. Your ticket for <strong>{{ $order->tour_title }}</strong> is attached to this email.</p>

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
@if($order->tour_option_name)
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Option</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->tour_option_name }}</td>
</tr>
@endif
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Date</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->tour_date->format('l, F j, Y') }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Time</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->tour_time }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Guests</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $order->guestLabel() }}</td>
</tr>
<tr>
<td style="padding: 10px 0 0 0; color: #a1a1aa; border-top: 1px solid #e4e4e7;">Total paid</td>
<td style="padding: 10px 0 0 0; color: #18181b; font-weight: 700; text-align: right; border-top: 1px solid #e4e4e7;">{{ number_format($order->total_amount / 100, 2) }} {{ $order->currency }}</td>
</tr>
</table>
</td>
</tr>
</table>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fffbeb; border-left: 4px solid #d97706; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 13px; line-height: 1.55; color: #3f3f46;">
<strong style="color: #18181b;">Cancellation &amp; no-show</strong><br>
Free cancellation more than 24 hours before the scheduled start or pickup time shown above. Less than 24 hours is generally non-refundable, except where mandatory law applies. No-show or unreachable customers may be charged the full amount. Full policy: {{ rtrim(config('app.frontend_url', config('app.url')), '/') }}/en/legal/booking-cancellation
</td>
</tr>
</table>

<table cellpadding="0" cellspacing="0" role="presentation" style="margin: 0 0 24px 0;">
<tr>
<td>
<a href="{{ $trackingUrl }}" style="display: inline-block; padding: 11px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 6px;">Track your order</a>
</td>
</tr>
</table>
<p style="margin: 0 0 24px 0; font-size: 12px; color: #a1a1aa; word-break: break-all;">Or copy this link: <a href="{{ $trackingUrl }}" style="color: #71717a;">{{ $trackingUrl }}</a></p>

<p style="margin: 0; font-size: 15px; line-height: 1.6; color: #3f3f46;">We look forward to seeing you!<br>Nordova Travel ehf.</p>
</td>
</tr>

<tr>
<td style="padding: 24px 32px; background-color: #fafafa; border-top: 1px solid #f0f0f1; text-align: center;">
<p style="margin: 0 0 8px 0; font-size: 12px; color: #a1a1aa;">Nordova Travel ehf. · Kt. 6608251180 · Iceland</p>
<p style="margin: 0; font-size: 12px; color: #a1a1aa;">
<a href="{{ rtrim(config('app.frontend_url', config('app.url')), '/') }}" style="color: #a1a1aa; text-decoration: underline;">nordova.is</a>
</p>
<p style="margin: 12px 0 0 0; font-size: 11px; color: #c4c4c8;">&copy; {{ date('Y') }} Nordova Travel ehf. All rights reserved.</p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>
