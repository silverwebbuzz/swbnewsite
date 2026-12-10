<?php

namespace App\Filament\Widgets;

use App\Enums\LeadStatus;
use App\Enums\UserRole;
use App\Models\Lead;
use App\Models\User;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

/**
 * Dashboard summary of the lead pipeline.
 */
class LeadStats extends StatsOverviewWidget
{
    protected static ?int $sort = 1;

    public static function canView(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasAnyRole([UserRole::SuperAdmin->value, UserRole::Editor->value]);
    }

    protected function getStats(): array
    {
        $real = Lead::query()->where('status', '!=', LeadStatus::Spam->value);

        return [
            Stat::make('New leads', (clone $real)->where('status', LeadStatus::New->value)->count())
                ->description('Waiting for a first reply')->color('info')
                ->url(route('filament.admin.resources.leads.index')),
            Stat::make('Leads this week', (clone $real)->where('created_at', '>=', now()->startOfWeek())->count())
                ->description((clone $real)->where('created_at', '>=', now()->subWeek()->startOfWeek())->where('created_at', '<', now()->startOfWeek())->count().' last week'),
            Stat::make('Won this month', (clone $real)->where('status', LeadStatus::Won->value)->where('updated_at', '>=', now()->startOfMonth())->count())
                ->color('success'),
        ];
    }
}
