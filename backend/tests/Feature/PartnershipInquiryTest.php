<?php

namespace Tests\Feature;

use App\Mail\NewPartnershipInquiryMail;
use App\Models\PartnershipInquiry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PartnershipInquiryTest extends TestCase
{
    use RefreshDatabase;

    public function test_submission_is_stored_and_emailed_to_the_partnerships_inbox(): void
    {
        Mail::fake();
        config(['services.partnerships.recipient_email' => 'partnerships@bestinrometour.com']);

        $response = $this->postJson('/api/partnership', [
            'name' => 'Jane Doe',
            'operation_country' => 'United States',
            'portfolio_link' => 'https://janedoetravel.test',
            'phone' => '+1 555 000 1111',
            'email' => 'jane@acmetravel.test',
            'message' => 'We would like to explore a travel agent partnership.',
        ]);

        $response->assertCreated();

        $this->assertDatabaseHas('partnership_inquiries', [
            'name' => 'Jane Doe',
            'operation_country' => 'United States',
            'email' => 'jane@acmetravel.test',
            'status' => PartnershipInquiry::STATUS_OPEN,
        ]);

        Mail::assertSent(NewPartnershipInquiryMail::class, function (NewPartnershipInquiryMail $mail) {
            return $mail->hasTo('partnerships@bestinrometour.com')
                && $mail->inquiry->name === 'Jane Doe';
        });
    }

    public function test_required_fields_are_validated(): void
    {
        $response = $this->postJson('/api/partnership', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'operation_country', 'phone', 'email', 'message']);
    }

    public function test_message_cannot_exceed_300_characters(): void
    {
        $response = $this->postJson('/api/partnership', [
            'name' => 'Jane Doe',
            'operation_country' => 'United States',
            'phone' => '+1 555 000 1111',
            'email' => 'jane@acmetravel.test',
            'message' => str_repeat('a', 301),
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors(['message']);
    }
}
