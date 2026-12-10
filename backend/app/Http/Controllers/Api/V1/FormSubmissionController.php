<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LeadStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitFormRequest;
use App\Mail\LeadReceived;
use App\Models\Form;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Mail;

/**
 * POST /api/v1/forms/{form:key}: stores a lead in the CRM and emails the team.
 */
class FormSubmissionController extends Controller
{
    private const CORE_FIELDS = ['name', 'email', 'phone', 'service', 'message'];

    public function __invoke(SubmitFormRequest $request, Form $form): JsonResponse
    {
        abort_unless($form->is_active, 404);

        $fieldNames = array_column($form->fields, 'name');
        $values = Arr::only($request->validated(), $fieldNames);
        $isSpam = $request->isHoneypotFilled();

        $lead = Lead::create([
            ...Arr::only($values, self::CORE_FIELDS),
            'form_id' => $form->id,
            'data' => Arr::except($values, self::CORE_FIELDS) ?: null,
            'page_url' => $request->validated('page_url'),
            'referrer' => $request->validated('referrer'),
            'utm' => array_filter($request->validated('utm') ?? []) ?: null,
            'ip_hash' => hash_hmac('sha256', (string) $request->ip(), (string) config('app.key')),
            'user_agent' => substr((string) $request->userAgent(), 0, 512),
            'status' => $isSpam ? LeadStatus::Spam : LeadStatus::New,
        ]);

        if (! $isSpam) {
            Mail::to($form->notify_email ?: config('cms.lead_notify_email'))->queue(new LeadReceived($lead));
        }

        return response()->json([
            'message' => $form->success_message ?: 'Thank you. We will reply within one business day.',
        ], 201);
    }
}
