@extends('emails.partials.base')

@section('title', 'New Travel Agent / Affiliate Inquiry')

@section('content')
<h1 style="margin: 0 0 4px 0; font-size: 20px; font-weight: 700; color: #18181b;">New affiliate inquiry</h1>
<p style="margin: 0 0 24px 0; font-size: 13px; color: #a1a1aa;">Submitted via the Travel Agent / Affiliate form</p>

<p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3f3f46;"><strong>{{ $inquiry->name }}</strong> submitted the Travel Agent / Affiliate form on bestinrometour.com.</p>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border-left: 4px solid #18181b; border-radius: 4px; margin-bottom: 24px;">
<tr>
<td style="padding: 20px 24px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="font-size: 14px;">
<tr>
<td style="padding: 6px 0; color: #a1a1aa; width: 160px;">Name</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $inquiry->name }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Operation country</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $inquiry->operation_country }}</td>
</tr>
@if($inquiry->portfolio_link)
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Portfolio / Website</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $inquiry->portfolio_link }}</td>
</tr>
@endif
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Phone</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $inquiry->phone }}</td>
</tr>
<tr>
<td style="padding: 6px 0; color: #a1a1aa;">Email</td>
<td style="padding: 6px 0; color: #18181b; font-weight: 600; text-align: right;">{{ $inquiry->email }}</td>
</tr>
</table>
</td>
</tr>
</table>

<p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.5px;">Message</p>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; margin-bottom: 24px;">
<tr>
<td style="padding: 16px 20px; font-size: 14px; line-height: 1.6; color: #3f3f46; white-space: pre-line;">{{ $inquiry->message }}</td>
</tr>
</table>

<p style="margin: 0; font-size: 13px; color: #a1a1aa;">Reply directly to this email to reach {{ $inquiry->name }} at {{ $inquiry->email }}.</p>
@endsection
