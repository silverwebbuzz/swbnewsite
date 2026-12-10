<?php

namespace App\Mail;

use App\Models\Lead;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Tells the team about a new enquiry. Reply-To is the visitor, so "reply" answers them.
 */
class LeadReceived extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Lead $lead) {}

    public function envelope(): Envelope
    {
        $service = $this->lead->service ? ' · '.$this->lead->service : '';

        return new Envelope(
            subject: 'New enquiry'.$service.' · '.str($this->lead->name ?: 'Website visitor')->limit(60),
            replyTo: $this->lead->email ? [new Address($this->lead->email, (string) $this->lead->name)] : [],
        );
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.lead-received', with: [
            'adminUrl' => url('/swbadmin/leads/'.$this->lead->id),
        ]);
    }
}
