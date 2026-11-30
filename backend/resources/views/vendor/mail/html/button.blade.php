@props([
    'url',
    'color' => 'primary',
    'align' => 'center',
])
@php
$palette = [
    'primary' => '#18181b',
    'success' => '#16a34a',
    'error' => '#dc2626',
];
$bg = $palette[$color] ?? $palette['primary'];
@endphp
<table class="action" align="{{ $align }}" width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td align="{{ $align }}" style="padding: 8px 0 4px 0;">
<table width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td align="{{ $align }}">
<table border="0" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td>
@if ($color === 'secondary')
<a href="{{ $url }}" class="button button-secondary" target="_blank" rel="noopener" style="display: inline-block; padding: 10px 22px; background: #ffffff; color: #18181b; text-decoration: none; font-weight: 600; font-size: 14px; border: 1px solid #d4d4d8; border-radius: 6px;">{!! $slot !!}</a>
@else
<a href="{{ $url }}" class="button button-{{ $color }}" target="_blank" rel="noopener" style="display: inline-block; padding: 11px 24px; background: {{ $bg }}; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 6px;">{!! $slot !!}</a>
@endif
</td>
</tr>
</table>
</td>
</tr>
</table>
</td>
</tr>
</table>
