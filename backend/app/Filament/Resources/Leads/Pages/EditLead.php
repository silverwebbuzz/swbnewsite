<?php

namespace App\Filament\Resources\Leads\Pages;

use App\Enums\LeadStatus;
use App\Filament\Resources\Leads\LeadResource;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;
use Filament\Support\Icons\Heroicon;

class EditLead extends EditRecord
{
    protected static string $resource = LeadResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('reply')->label('Reply by email')->icon(Heroicon::OutlinedEnvelope)
                ->visible(fn (): bool => filled($this->record->email))
                ->url(fn (): string => 'mailto:'.$this->record->email.'?subject='.rawurlencode('Re: your enquiry to Silver WebBuzz')),
            Action::make('whatsapp')->label('WhatsApp')->icon(Heroicon::OutlinedChatBubbleLeftEllipsis)->color('gray')
                ->visible(fn (): bool => strlen(preg_replace('/\D/', '', (string) $this->record->phone)) >= 8)
                ->url(fn (): string => 'https://wa.me/'.preg_replace('/\D/', '', (string) $this->record->phone), shouldOpenInNewTab: true),
            Action::make('spam')->label('Mark as spam')->color('danger')->requiresConfirmation()
                ->visible(fn (): bool => $this->record->status !== LeadStatus::Spam)
                ->action(fn () => $this->record->update(['status' => LeadStatus::Spam])),
            DeleteAction::make(),
        ];
    }
}
