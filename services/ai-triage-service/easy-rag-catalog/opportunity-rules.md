# Opportunity Creation Rules

Use these guidelines to open a sales or success “Opportunity” when direct incentives (OFFER) or immediate human remediation (FOLLOWUP) are not the best fit. Opportunities represent potential revenue or strategic engagement that should be tracked through a pipeline.

## Principles

1. Create opportunities when sentiment is neutral/uncertain but interest is implied.
2. Prefer opportunities when discovery/consultation is needed before recommending an offer.
3. Do not create duplicates for the same `correlationId` or the same customer-intent tuple within a cooling window.
4. Preserve `correlationId` across events for end-to-end observability.
5. Reason field is REQUIRED and must reference the customer's feedback context (product/topic + short quote/keyword). Example format: `"Sales opportunity of <topic> identified from feedback '<quote>' provided by the customer."`

## Disqualification Signals

- Irrelevant content, spam, or malicious text.
- No contactability or explicit opt-out.
- Clear dissatisfaction requiring remediation first (consider FOLLOWUP and/or OFFER before OPPORTUNITY).

- Base score by signal strength:
  - Explicit interest mention (e.g., "considering upgrade"): +30
  - Product comparison or spec inquiry: +20
  - Segment boost (VIP, high LTV): +15
  - Recent purchase (upsell window): +10
  - Website/app behavioral hints (viewed product pages): +10 (future)
- Deductions:
  - Ambiguous language with no product: −10
  - Low historical engagement: −5
  - Recent no-response to outreach: −10

Scoring bands:

- 70–100: Hot — route to account executive immediately.
- 40–69: Warm — assign to inside sales or success team.
- 0–39: Nurture — add to campaign or revisit after new info.

## Opportunity Lifecycle

Stages and typical next steps:

1. Opened
   - Created from AI triage; includes `correlationId`, intent summary, and initial leadScore.
   - Next steps: assign owner, schedule qualification.
2. Qualified
   - Fit, needs, and timing assessed; update `details` accordingly.
   - Next steps: tailor proposal or direct to OFFER if appropriate.
3. Proposal
   - Pricing/packaging prepared; coordinate with procurement if B2B.
   - Next steps: send proposal, set follow-up date.
4. Negotiation
   - Iterate on terms; track blockers and decision makers.
5. Won / Lost / On Hold
   - Emit `FinalTaskEvent` on conclusion and a `TraceMessage ACTION_COMPLETE`.

## Data Requirements for TriageActionEvent (OPPORTUNITY)

- `correlationId`: required; from ingest.
- `actionType`: `OPPORTUNITY`.
- `summary`: one-line description of the intent.
- `details` (recommended):
  - `leadScore`: numeric string 0–100.
  - `intent`: short label (e.g., "upgrade", "cross-sell", "enterprise")
  - `product`: mentioned product or category if known.
  - `segment`: VIP/standard or other segment labels.
  - `nextStep`: initial human action ("qualify call", "demo", "email intro").

## Routing and Ownership

- Route by product line or region if known.
- VIP or Hot leads → senior account owners.
- Enterprise/integration cues → solutions engineering or B2B team.

## De-duplication and Cooling Windows

- Avoid a new opportunity for the same customer + intent within 14 days unless new data appears.
- If an opportunity is open for the same `correlationId`, do not create another.

## Examples

1. Feedback: "Thinking about upgrading to model Z, how’s the camera?"
   - Action: OPPORTUNITY
   - leadScore: 65 (explicit interest +20, product inquiry +20, recent purchase +10, minor deductions)
   - nextStep: qualify with product specialist; propose upgrade path.
   - Reason: Sales opportunity of model Z upgrade identified from feedback 'Thinking about upgrading to model Z, how’s the camera?' provided by the customer.

2. Feedback: "We’re rolling out a new team and need accessories for 50 devices"
   - Action: OPPORTUNITY
   - leadScore: 85 (enterprise context +30, large volume +30, VIP +15, deductions 0)
   - nextStep: route to B2B; schedule scoping call.
   - Reason: Sales opportunity for bulk accessories identified from feedback 'need accessories for 50 devices' provided by the customer.

3. Feedback: "Not sure if the pro plan is worth it" (neutral)
   - Action: OPPORTUNITY
   - leadScore: 45 (budget/fit question +20, neutral +0, segment +0)
   - nextStep: send comparison matrix; offer demo; evaluate OFFER later.
   - Reason: Sales opportunity regarding pro plan value identified from feedback 'Not sure if the pro plan is worth it' provided by the customer.

4. Feedback: "Can’t login; error E401" (negative)
   - Action: FOLLOWUP (not opportunity)
   - Rationale: support issue first; convert later if sentiment improves.

## Edge Cases

- Mixed signals (positive product interest + negative service friction): prefer FOLLOWUP first; create OPPORTUNITY only after remediation or if interest is strong and parallel handling is possible.
- Unknown product + vague interest: create low-score opportunity (≤40) and request details.
- Privacy or compliance flags: do not create opportunities until cleared.

## KPIs and Feedback Loop

- Track conversion rates by stage and segment.
- Measure time-to-first-touch and time-in-stage.
- Compare outcomes for opportunities created by AI vs. manual to refine heuristics.
- Feed back win/loss reasons to improve prompts and rules.

## Final Notes

- Keep `summary` and `details` succinct to reduce noise downstream.
- Prefer opportunities over offers when discovery is genuinely required.
- Ensure every opportunity has an explicit `nextStep` to avoid stagnation.
