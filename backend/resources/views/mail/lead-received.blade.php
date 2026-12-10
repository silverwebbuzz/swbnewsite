<x-mail::message>
# New enquiry from the website

**Name:** {{ $lead->name ?: '(not given)' }}<br>
**Email:** {{ $lead->email ?: '(not given)' }}<br>
**Phone:** {{ $lead->phone ?: '(not given)' }}<br>
**Service:** {{ $lead->service ?: '(not given)' }}

**Message**

{{ $lead->message }}

@foreach ($lead->data ?? [] as $field => $value)
**{{ str($field)->headline() }}:** {{ is_array($value) ? implode(', ', $value) : $value }}<br>
@endforeach

Sent from {{ $lead->page_url ?: 'the website' }}

<x-mail::button :url="$adminUrl">
Open in the CRM
</x-mail::button>
</x-mail::message>
