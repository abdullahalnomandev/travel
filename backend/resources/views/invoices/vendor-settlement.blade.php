<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Settlement {{ $invoice->invoice_number }}</title>
    <style>
        body { font-family: DejaVu Sans, Arial, sans-serif; color: #111827; font-size: 12px; margin: 36px; }
        h1 { font-size: 22px; margin: 0 0 4px; color: #111c3f; }
        .muted { color: #6b7280; font-size: 11px; }
        .header { border-bottom: 2px solid #111c3f; padding-bottom: 16px; margin-bottom: 24px; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-size: 10px; font-weight: bold; text-transform: uppercase; }
        .grid { width: 100%; margin-bottom: 20px; }
        .grid td { vertical-align: top; width: 50%; padding: 0 8px 0 0; }
        .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; margin-bottom: 16px; }
        .box-title { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af; margin-bottom: 6px; }
        table.items { width: 100%; border-collapse: collapse; margin-top: 8px; }
        table.items th { text-align: left; font-size: 10px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding: 8px 6px; }
        table.items td { border-bottom: 1px solid #f3f4f6; padding: 10px 6px; }
        .amount { text-align: right; white-space: nowrap; }
        .credit { color: #059669; }
        .debit { color: #dc2626; }
        .totals { margin-top: 20px; width: 100%; }
        .totals td { padding: 6px 0; }
        .totals .label { color: #6b7280; }
        .totals .net { font-size: 16px; font-weight: bold; color: #111c3f; border-top: 2px solid #111c3f; padding-top: 10px; }
        .footer { margin-top: 32px; font-size: 10px; color: #9ca3af; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <table style="width:100%; border:none;">
            <tr>
                <td style="border:none;">
                    <h1>Vendor settlement invoice</h1>
                    <p class="muted">{{ $siteName }}</p>
                </td>
                <td style="border:none; text-align:right;">
                    <p style="font-size:14px; font-weight:bold; margin:0;">{{ $invoice->invoice_number }}</p>
                    <p class="muted">Period {{ $invoice->periodLabel() }}</p>
                    <span class="badge">{{ $invoice->status_label }}</span>
                </td>
            </tr>
        </table>
    </div>

    <table class="grid" style="border:none;">
        <tr>
            <td style="border:none;">
                <div class="box">
                    <div class="box-title">Vendor</div>
                    <strong>{{ $invoice->vendor?->vendorProfile?->business_name ?: $invoice->vendor?->name }}</strong><br>
                    <span class="muted">V-{{ $invoice->vendor_id }} · {{ $invoice->vendor?->email }}</span>
                </div>
            </td>
            <td style="border:none;">
                <div class="box">
                    <div class="box-title">Invoice dates</div>
                    Created {{ $invoice->created_at?->format('M j, Y g:i A') }}<br>
                    @if($invoice->processed_at)
                        Processed {{ $invoice->processed_at->format('M j, Y g:i A') }}
                    @endif
                </div>
            </td>
        </tr>
    </table>

    <div class="box-title">Line items</div>
    <table class="items">
        <thead>
            <tr>
                <th>Description</th>
                <th>Type</th>
                <th class="amount">Amount</th>
            </tr>
        </thead>
        <tbody>
            @foreach($invoice->lines as $line)
                <tr>
                    <td>{{ $line->description }}</td>
                    <td>{{ ucfirst($line->entry_type) }}</td>
                    <td class="amount {{ $line->entry_type === 'credit' ? 'credit' : 'debit' }}">
                        {{ $line->entry_type === 'credit' ? '+' : '−' }}{{ number_format($line->amount / 100, 2) }} {{ $invoice->currency }}
                    </td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals" style="border:none; width: 280px; margin-left: auto;">
        <tr>
            <td class="label">Credits</td>
            <td class="amount">{{ number_format($invoice->credit_total / 100, 2) }} {{ $invoice->currency }}</td>
        </tr>
        <tr>
            <td class="label">Debits</td>
            <td class="amount">{{ number_format($invoice->debit_total / 100, 2) }} {{ $invoice->currency }}</td>
        </tr>
        <tr>
            <td class="net">Net payout</td>
            <td class="amount net">{{ number_format($invoice->net_amount / 100, 2) }} {{ $invoice->currency }}</td>
        </tr>
    </table>

    @if($invoice->admin_note)
        <div class="box" style="margin-top: 20px;">
            <div class="box-title">Admin note</div>
            {{ $invoice->admin_note }}
        </div>
    @endif

    <p class="footer">Generated {{ $issuedAt->format('M j, Y g:i A') }} · {{ $invoice->invoice_number }}</p>
</body>
</html>
