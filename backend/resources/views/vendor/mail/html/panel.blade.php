@props(['color' => 'default'])
@php
$borderColor = ['success' => '#16a34a', 'error' => '#dc2626'][$color] ?? '#18181b';
@endphp
<table class="panel" width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin: 24px 0; background-color: #fafafa; border-left: 4px solid {{ $borderColor }}; border-radius: 4px;">
<tr>
<td class="panel-content" style="padding: 20px 24px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td class="panel-item" style="color: #3f3f46; font-size: 14px; line-height: 1.7;">
{{ Illuminate\Mail\Markdown::parse($slot) }}
</td>
</tr>
</table>
</td>
</tr>
</table>

