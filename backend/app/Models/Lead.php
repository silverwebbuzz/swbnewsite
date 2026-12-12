<?php

namespace App\Models;

use App\Enums\LeadStatus;
use Database\Factories\LeadFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/**
 * Enquiry captured by a site form: the built-in CRM record.
 */
#[Fillable(['form_id', 'name', 'email', 'phone', 'service', 'message', 'data', 'page_url', 'referrer', 'utm', 'ip_hash', 'user_agent', 'status', 'assigned_to'])]
class Lead extends Model
{
    /** @use HasFactory<LeadFactory> */
    use HasFactory, LogsActivity, MassPrunable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['data' => 'array', 'utm' => 'array', 'status' => LeadStatus::class];
    }

    /**
     * @return BelongsTo<Form, $this>
     */
    public function form(): BelongsTo
    {
        return $this->belongsTo(Form::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /**
     * @return HasMany<LeadNote, $this>
     */
    public function notes(): HasMany
    {
        return $this->hasMany(LeadNote::class)->latest();
    }

    /**
     * Retention promised in the privacy policy: spam after 30 days; enquiries that did not
     * become clients 24 months after their last update. Won leads (clients) are kept.
     *
     * @return Builder<static>
     */
    public function prunable(): Builder
    {
        return static::query()
            ->where(fn (Builder $query) => $query->where('status', LeadStatus::Spam)->where('updated_at', '<', now()->subDays(30)))
            ->orWhere(fn (Builder $query) => $query->where('status', '!=', LeadStatus::Won)->where('updated_at', '<', now()->subMonths(24)));
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logOnly(['status', 'assigned_to'])->logOnlyDirty()->dontLogEmptyChanges();
    }
}
