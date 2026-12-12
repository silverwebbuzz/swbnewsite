<?php

namespace Tests\Feature;

use App\Enums\LeadStatus;
use App\Models\Lead;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LeadRetentionTest extends TestCase
{
    use RefreshDatabase;

    public function test_pruning_removes_old_spam_and_stale_enquiries_but_keeps_clients(): void
    {
        $oldSpam = $this->lead(LeadStatus::Spam, now()->subDays(31));
        $recentSpam = $this->lead(LeadStatus::Spam, now()->subDays(5));
        $staleLost = $this->lead(LeadStatus::Lost, now()->subMonths(25));
        $staleNew = $this->lead(LeadStatus::New, now()->subMonths(25));
        $recentLost = $this->lead(LeadStatus::Lost, now()->subMonths(6));
        $oldClient = $this->lead(LeadStatus::Won, now()->subMonths(40));

        $this->artisan('model:prune', ['--model' => [Lead::class]])->assertSuccessful();

        $this->assertModelMissing($oldSpam);
        $this->assertModelMissing($staleLost);
        $this->assertModelMissing($staleNew);
        $this->assertModelExists($recentSpam);
        $this->assertModelExists($recentLost);
        $this->assertModelExists($oldClient);
    }

    private function lead(LeadStatus $status, \DateTimeInterface $updatedAt): Lead
    {
        $lead = Lead::factory()->create(['status' => $status]);
        $lead->forceFill(['updated_at' => $updatedAt])->saveQuietly();

        return $lead;
    }
}
