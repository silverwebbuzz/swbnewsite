<?php

namespace App\Filament\Resources\Leads\Pages;

use App\Filament\Resources\Leads\LeadResource;
use App\Models\Lead;
use Filament\Actions\Action;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;
use Filament\Support\Icons\Heroicon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ListLeads extends ListRecords
{
    protected static string $resource = LeadResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('export')->label('Export CSV')->icon(Heroicon::OutlinedArrowDownTray)->color('gray')
                ->action(fn (): StreamedResponse => $this->exportCsv()),
            CreateAction::make()->label('Add lead'),
        ];
    }

    /**
     * Downloads the leads matching the current filters and search.
     */
    private function exportCsv(): StreamedResponse
    {
        $query = $this->getFilteredSortedTableQuery();

        return response()->streamDownload(function () use ($query): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Received', 'Name', 'Email', 'Phone', 'Service', 'Status', 'Owner', 'Message', 'Page']);
            $query->with('assignee')->lazy()->each(function (Lead $lead) use ($out): void {
                fputcsv($out, array_map(
                    // Neutralise spreadsheet formulas in visitor-supplied text.
                    fn (?string $v): string => preg_match('/^[=+\-@\t\r]/', (string) $v) ? "'".$v : (string) $v,
                    [$lead->created_at?->toDateTimeString(), $lead->name, $lead->email, $lead->phone, $lead->service, $lead->status->label(), $lead->assignee?->name, $lead->message, $lead->page_url],
                ));
            });
            fclose($out);
        }, 'leads-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv']);
    }
}
