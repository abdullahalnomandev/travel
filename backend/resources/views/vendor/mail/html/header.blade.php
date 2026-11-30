@props(['url'])
<tr>
<td class="header" style="padding: 24px 32px; border-bottom: 1px solid #f0f0f1;">
<a href="{{ $url }}" style="display: inline-block; text-decoration: none; font-size: 17px; font-weight: 700; color: #18181b; letter-spacing: -0.2px;">
{!! $slot !!}
</a>
</td>
</tr>
