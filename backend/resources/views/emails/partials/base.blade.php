<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>@yield('title', config('app.name'))</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5; color: #3f3f46;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #f4f4f5; margin: 0; padding: 32px 16px;">
<tr>
<td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden;">

<!-- Header -->
<tr>
<td style="padding: 24px 32px; border-bottom: 1px solid #f0f0f1;">
<span style="font-size: 17px; font-weight: 700; color: #18181b; letter-spacing: -0.2px;">Best in Rome Tour</span>
</td>
</tr>

@hasSection('badge')
<tr>
<td style="padding: 16px 32px; background-color: {{ $badgeBg ?? '#f0fdf4' }}; border-bottom: 1px solid {{ $badgeBorder ?? '#dcfce7' }};">
<span style="font-size: 14px; font-weight: 600; color: {{ $badgeColor ?? '#15803d' }};">@yield('badge')</span>
</td>
</tr>
@endif

<!-- Body -->
<tr>
<td style="padding: 32px;">
@yield('content')
</td>
</tr>

<!-- Footer -->
<tr>
<td style="padding: 24px 32px; background-color: #fafafa; border-top: 1px solid #f0f0f1; text-align: center;">
<p style="margin: 0 0 8px 0; font-size: 12px; color: #a1a1aa;">Via del Corso 123, 00186 Roma RM, Italy</p>
<p style="margin: 0; font-size: 12px; color: #a1a1aa;">
<a href="mailto:hello@bestinrometour.com" style="color: #a1a1aa; text-decoration: underline;">hello@bestinrometour.com</a>
&nbsp;&middot;&nbsp;
<a href="{{ config('app.frontend_url', config('app.url')) }}" style="color: #a1a1aa; text-decoration: underline;">bestinrometour.com</a>
</p>
<p style="margin: 12px 0 0 0; font-size: 11px; color: #c4c4c8;">&copy; {{ date('Y') }} Best in Rome Tour. All rights reserved.</p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>
