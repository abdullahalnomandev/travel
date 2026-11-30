<?php

namespace App\Services;
use App\Models\Order;
use App\Support\FrontendUrl;
use Barryvdh\DomPDF\Facade\Pdf;
use chillerlan\QRCode\Common\EccLevel;
use chillerlan\QRCode\Output\QRGdImagePNG;
use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class TicketPdfService
{
    public function refreshForOrder(Order $order): string
    {
        if (! $order->isPaid()) {
            throw new \InvalidArgumentException('Cannot generate a ticket for an unpaid order.');
        }

        return $this->generate($order);
    }

    public function generate(Order $order): string
    {
        $order->load(['tour', 'tourOption']);

        $verificationUrl = FrontendUrl::orderTrack($order->order_number);
        $qrPngDataUri = (new QRCode(new QROptions([
            'outputInterface' => QRGdImagePNG::class,
            'scale' => 8,
            'outputBase64' => true,
            'eccLevel' => EccLevel::H,
        ])))->render($verificationUrl);

        $pdf = Pdf::loadView('tickets.order-ticket', [
            'order' => $order,
            'siteName' => $this->resolveSiteName(),
            'qrPngDataUri' => $qrPngDataUri,
            'verificationUrl' => $verificationUrl,
            'tourImageBase64' => $this->resolveTourImageBase64($order->tour_image),
            'issuedAt' => now(),
        ])->setPaper('a4', 'portrait');

        $path = 'tickets/'.$order->order_number.'.pdf';

        Storage::disk('local')->put($path, $pdf->output());

        $order->update(['ticket_pdf_path' => $path]);

        return $path;
    }

    private function resolveSiteName(): string
    {
        $appName = trim((string) config('app.name', ''));

        if ($appName !== '' && strcasecmp($appName, 'laravel') !== 0) {
            return $appName;
        }

        return 'Nordova Travels';
    }

    private function resolveTourImageBase64(?string $path): ?string
    {
        if (! $path || Str::startsWith($path, ['http://', 'https://', 'data:'])) {
            return null;
        }

        $relativePath = Str::contains($path, '/storage/')
            ? ltrim(Str::after($path, '/storage/'), '/')
            : ltrim($path, '/');

        if ($relativePath === '' || ! Storage::disk('public')->exists($relativePath)) {
            return null;
        }

        $contents = Storage::disk('public')->get($relativePath);

        if ($contents === '' || $contents === false) {
            return null;
        }

        $extension = strtolower(pathinfo($relativePath, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            default => 'image/jpeg',
        };

        return 'data:'.$mime.';base64,'.base64_encode($contents);
    }
}
