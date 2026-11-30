<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice {{ $order->order_number }}</title>
    <style>
        body { font-family: Arial, sans-serif; color: #111; margin: 40px; }
        h1 { margin: 0 0 8px; font-size: 28px; }
        .muted { color: #666; font-size: 14px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 32px; }
        table { width: 100%; border-collapse: collapse; margin-top: 32px; }
        th, td { border-bottom: 1px solid #e5e7eb; padding: 12px 8px; text-align: left; font-size: 14px; }
        th { color: #666; font-weight: 600; }
        .total { margin-top: 24px; text-align: right; font-size: 18px; font-weight: bold; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-size: 12px; font-weight: 600; }
    </style>
</head>
<body>
    <h1>Invoice</h1>
    <p class="muted">Order {{ $order->order_number }}</p>
    <p class="muted">Issued {{ $order->created_at?->format('M j, Y g:i A') }}</p>

    <div class="grid">
        <div>
            <strong>Bill to</strong>
            <p>{{ $order->customer_name }}<br>{{ $order->customer_email }}<br>{{ $order->customer_phone }}</p>
        </div>
        <div>
            <strong>Tour details</strong>
            <p>
                {{ $order->tour_title }}<br>
                {{ $order->tour_location }}<br>
                {{ $order->tour_date?->format('M j, Y') }} at {{ $order->tour_time }}
            </p>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th>Description</th>
                <th>Guests</th>
                <th>Amount</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>
                    {{ $order->tour_option_name }}<br>
                    <span class="muted">{{ $order->tour_title }}</span>
                </td>
                <td>{{ $order->guestLabel() }}</td>
                <td>{{ number_format($order->total_amount / 100, 2) }} {{ $order->currency }}</td>
            </tr>
        </tbody>
    </table>

    <p class="total">Total: {{ number_format($order->total_amount / 100, 2) }} {{ $order->currency }}</p>

    <p>
        Status: <span class="badge">{{ $order->admin_status_label }}</span>
        @if($payment)
            &nbsp; Payment: <span class="badge">{{ $payment->admin_status_label }}</span>
        @endif
    </p>

    @if($payment?->transaction_number)
        <p class="muted">Transaction: {{ $payment->transaction_number }}</p>
    @endif

    @if($order->notes)
        <p><strong>Notes:</strong> {{ $order->notes }}</p>
    @endif
</body>
</html>
