<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Ticket - {{ $order->order_number }}</title>
    <style>
        @page {
            margin: 28px;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: DejaVu Sans, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 0;
            background: #f8fafc;
        }

        .page {
            width: 100%;
            max-width: 720px;
            margin: 0 auto;
        }

        .ticket {
            width: 100%;
            border: 2px solid #111c3f;
            border-radius: 16px;
            overflow: hidden;
            background: #ffffff;
        }

        .ticket-header {
            background: #111c3f;
            color: #ffffff;
            padding: 18px 22px;
        }

        .ticket-header-table {
            width: 100%;
            border-collapse: collapse;
        }

        .brand-name {
            font-size: 20px;
            font-weight: bold;
            letter-spacing: 0.5px;
            margin: 0;
        }

        .brand-subtitle {
            font-size: 11px;
            color: #cbd5e1;
            margin: 4px 0 0;
            text-transform: uppercase;
            letter-spacing: 1.4px;
        }

        .admit-badge {
            display: inline-block;
            border: 2px solid #ffffff;
            color: #ffffff;
            font-size: 11px;
            font-weight: bold;
            letter-spacing: 2px;
            text-transform: uppercase;
            padding: 8px 12px;
            text-align: center;
        }

        .ticket-body-table {
            width: 100%;
            border-collapse: collapse;
        }

        .ticket-main {
            width: 68%;
            vertical-align: top;
            padding: 20px 22px;
            border-right: 2px dashed #cbd5e1;
        }

        .ticket-stub {
            width: 32%;
            vertical-align: top;
            padding: 20px 16px;
            background: #f8fafc;
            text-align: center;
        }

        .ticket-label {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 1.2px;
            color: #64748b;
            margin: 0 0 4px;
        }

        .ticket-value {
            font-size: 14px;
            font-weight: bold;
            color: #0f172a;
            margin: 0 0 14px;
        }

        .tour-title {
            font-size: 18px;
            font-weight: bold;
            color: #111c3f;
            margin: 0 0 4px;
            line-height: 1.3;
        }

        .tour-option {
            font-size: 12px;
            color: #475569;
            margin: 0 0 14px;
        }

        .tour-image {
            width: 100%;
            max-width: 280px;
            height: 120px;
            object-fit: cover;
            border-radius: 10px;
            border: 1px solid #e2e8f0;
            margin-bottom: 14px;
        }

        .details-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
        }

        .details-table td {
            width: 50%;
            vertical-align: top;
            padding: 0 8px 12px 0;
        }

        .qr-box {
            width: 132px;
            height: 132px;
            margin: 0 auto 10px;
            padding: 8px;
            background: #ffffff;
            border: 1px solid #dbeafe;
            border-radius: 10px;
        }

        .qr-image {
            width: 116px;
            height: 116px;
        }

        .order-code {
            font-size: 13px;
            font-weight: bold;
            letter-spacing: 1px;
            color: #111c3f;
            margin: 0;
            word-break: break-all;
        }

        .stub-meta {
            font-size: 10px;
            color: #475569;
            margin: 8px 0 0;
            line-height: 1.5;
        }

        .status-pill {
            display: inline-block;
            background: #dcfce7;
            color: #166534;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 1px;
            padding: 5px 10px;
            border-radius: 999px;
            margin-bottom: 12px;
        }

        .ticket-footer {
            border-top: 1px solid #e2e8f0;
            padding: 14px 22px;
            background: #f8fafc;
        }

        .footer-text {
            font-size: 10px;
            color: #64748b;
            line-height: 1.6;
            margin: 0;
        }

        .barcode-line {
            margin-top: 10px;
            font-size: 10px;
            letter-spacing: 3px;
            color: #94a3b8;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="page">
        <div class="ticket">
            <div class="ticket-header">
                <table class="ticket-header-table">
                    <tr>
                        <td>
                            <p class="brand-name">{{ $siteName }}</p>
                            <p class="brand-subtitle">Official Tour E-Ticket</p>
                        </td>
                        <td style="width: 120px; text-align: right;">
                            <span class="admit-badge">Admit One</span>
                        </td>
                    </tr>
                </table>
            </div>

            <table class="ticket-body-table">
                <tr>
                    <td class="ticket-main">
                        @if(!empty($tourImageBase64))
                            <img src="{{ $tourImageBase64 }}" alt="Tour image" class="tour-image">
                        @endif

                        <p class="ticket-label">Tour</p>
                        <p class="tour-title">{{ $order->tour_title }}</p>
                        <p class="tour-option">{{ $order->tour_option_name }}</p>

                        <table class="details-table">
                            <tr>
                                <td>
                                    <p class="ticket-label">Guest Name</p>
                                    <p class="ticket-value">{{ $order->customer_name }}</p>
                                </td>
                                <td>
                                    <p class="ticket-label">Location</p>
                                    <p class="ticket-value">{{ $order->tour_location }}</p>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <p class="ticket-label">Date</p>
                                    <p class="ticket-value">{{ $order->tour_date->format('l, F j, Y') }}</p>
                                </td>
                                <td>
                                    <p class="ticket-label">Time</p>
                                    <p class="ticket-value">{{ $order->tour_time }}</p>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <p class="ticket-label">Guests</p>
                                    <p class="ticket-value">
                                        {{ $order->adults }} Adult{{ $order->adults !== 1 ? 's' : '' }}
                                        @if($order->children > 0)
                                            , {{ $order->children }} Child{{ $order->children !== 1 ? 'ren' : '' }}
                                        @endif
                                    </p>
                                </td>
                                <td>
                                    <p class="ticket-label">Total Paid</p>
                                    <p class="ticket-value">{{ number_format($order->total_amount / 100, 2) }} {{ $order->currency }}</p>
                                </td>
                            </tr>
                        </table>
                    </td>

                    <td class="ticket-stub">
                        <span class="status-pill">Confirmed</span>

                        <div class="qr-box">
                            <img src="{{ $qrPngDataUri }}" alt="Ticket QR code" class="qr-image">
                        </div>

                        <p class="ticket-label">Scan To Verify</p>
                        <p class="order-code">{{ $order->order_number }}</p>

                        <p class="stub-meta">
                            {{ $order->guestLabel() }}<br>
                            Issued {{ $issuedAt->format('M j, Y') }}
                        </p>
                    </td>
                </tr>
            </table>

            <div class="ticket-footer">
                <p class="footer-text">
                    This is your official entry ticket. Please present it printed or on your mobile device at the meeting point.
                    Staff may scan the QR code to verify your booking. For support, reference order
                    <strong>{{ $order->order_number }}</strong> or visit {{ $verificationUrl }}.
                </p>
                <p class="barcode-line">||||| {{ strtoupper($order->order_number) }} |||||</p>
            </div>
        </div>
    </div>
</body>
</html>
