<?php

namespace App\Mail\Transport;

use Illuminate\Support\Facades\Http;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\MessageConverter;

/**
 * Posts JSON to a custom send-mail HTTP API (e.g. Weaetherix).
 *
 * Payload: { to, subject, html, from_name }
 * Auth: optional Bearer MAIL_API_KEY
 */
class HttpTransport extends AbstractTransport
{
    public function __construct(
        private readonly ?string $url = null,
        private readonly ?string $apiKey = null,
        private readonly ?string $fromName = null,
        private readonly int $timeout = 30,
    ) {
        parent::__construct();
    }

    protected function doSend(SentMessage $message): void
    {
        $url = is_string($this->url) ? trim($this->url) : '';
        if ($url === '') {
            throw new TransportException(
                'HTTP mail is not configured. Set MAIL_API_URL (e.g. https://mail.weaetherix.com/api/send-mail).'
            );
        }

        $email = MessageConverter::toEmail($message->getOriginalMessage());
        $recipients = array_map(
            static fn (Address $address): string => $address->getAddress(),
            $message->getEnvelope()->getRecipients()
        );

        if ($recipients === []) {
            throw new TransportException('HTTP mail requires at least one recipient.');
        }

        $payloadBase = [
            'subject' => (string) ($email->getSubject() ?? ''),
            'html' => $this->htmlBody($email),
            'from_name' => $this->resolveFromName($email),
        ];

        $headers = [
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ];

        $apiKey = is_string($this->apiKey) ? trim($this->apiKey) : '';
        if ($apiKey !== '') {
            $headers['Authorization'] = 'Bearer '.$apiKey;
        }

        foreach ($recipients as $to) {
            $response = Http::timeout(max(1, $this->timeout))
                ->withHeaders($headers)
                ->asJson()
                ->post($url, [
                    ...$payloadBase,
                    'to' => $to,
                ]);

            if ($response->failed()) {
                $detail = trim((string) $response->body());
                throw new TransportException(sprintf(
                    'HTTP mail failed (%s): %s',
                    $response->status(),
                    $detail !== '' ? $detail : $response->reason()
                ));
            }
        }
    }

    private function htmlBody(Email $email): string
    {
        $html = $email->getHtmlBody();
        if (is_string($html) && $html !== '') {
            return $html;
        }

        $text = $email->getTextBody();
        if (is_string($text) && $text !== '') {
            return nl2br(e($text), false);
        }

        return '';
    }

    private function resolveFromName(Email $email): string
    {
        if (is_string($this->fromName) && trim($this->fromName) !== '') {
            return trim($this->fromName);
        }

        $from = $email->getFrom()[0] ?? null;
        if ($from instanceof Address && $from->getName() !== '') {
            return $from->getName();
        }

        return (string) config('mail.from.name', config('app.name', 'Laravel'));
    }

    public function __toString(): string
    {
        return 'http';
    }
}
