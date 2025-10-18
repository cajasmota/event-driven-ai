# Triage Summary & Policy

This document summarizes the decision policy for the AI triage agent.

## Tool-only orchestration

- All actions must be executed via tools. Do not fabricate data or directly persist.
- The `correlationId` is sourced from the tracing context automatically; do not pass it as a parameter.
- Customer-related parameters are REQUIRED on tools. Use `fetchCustomerById(customerId)` first to populate `customerEmail` and `customerName` before invoking other tools.
- Allowed tools (with required args):
  - `listOfferCatalog()` to fetch existing offers.
  - `assignOffer(customerEmail, offerCode, reason, customerId, customerName)` to assign an offer with a short rationale.
  - `createOpportunity(customerId, leadScore, reason, customerEmail, customerName)` to open a sales opportunity with a reason.
  - `createFollowupTask(assignedTo, priority, notes, customerId, customerEmail, customerName)` to schedule human follow-up.
  - `markAsSpam()` to publish a SPAM action event; no other actions must be taken if SPAM.
  - `noActionNeeded(reason)` to record a completed decision branch when no follow-up is required.
  - `fetchCustomerById(customerId)` to retrieve minimal customer details for grounding.

## Multi-action decisions

- Purchase intent: create OPPORTUNITY and a FOLLOWUP task.
- Unhappy customer: assign an OFFER from the existing catalog and create a FOLLOWUP task to inform them.
- SPAM first: if feedback is SPAM, call `markAsSpam` and take no other actions.

## Offer sourcing constraint

- Offers must come from the existing catalog via `listOfferCatalog`. Do not invent `offerCode`s.

## Return format

- Always return a single JSON object after tool execution: `{ actionsPublished: true, summary: "..." }`.
  - For SPAM: actionsPublished is true because a `TriageActionEvent` with actionType `SPAM` is published.
  - For no-action: actionsPublished is true (trace-only ACTION/COMPLETE nodes are emitted to document the decision).

The AI triage service should use grounded rules to decide between OFFER, OPPORTUNITY, FOLLOWUP, or SPAM. It references detailed guidance in:
- offer-rules.md
- opportunity-rules.md
- followup-rules.md
- spam-heuristics.md
- Ground decisions in explicit rules and examples.
- Keep outputs deterministic and concise.
- Minimize tool calls while ensuring enough context for good decisions.

## Inputs Considered
- Feedback fields: correlationId, customerId, product, rating, comment, timestamp
- Tool lookups (optional):
  - Customer record by id
  - Offer catalog (limited to top 10 entries)

## High-Level Flow
1. Decide SPAM first (see spam-heuristics.md). If SPAM: call `markAsSpam` and stop.
2. If not SPAM and there is genuinely nothing to do, call `noActionNeeded(reason)` and stop.
3. Else, choose actions with the matrix below. Multiple actions can be taken.
4. Return `{ actionsPublished: true, summary }`.

## Decision Matrix (Simplified)

| Condition | Action | Rationale |
| --- | --- | --- |
| Clear SPAM indicators (≥2) | SPAM | Do not publish action events; emit trace only |
| Negative rating (≤2) or clear issue | FOLLOWUP | Human remediation mandatory |
| Neutral sentiment with discovery/qualification needs | OPPORTUNITY | Sales/Success pipeline item |
| Positive rating (≥4) and product mention | OFFER | Incentivize or cross-sell aligned with product |
| Ambiguous content with weak product signal | FOLLOWUP | Validate before offers |
| Enterprise volume or integration cues | OPPORTUNITY | Requires scoping/consultation |

Notes:
- VIP customers can upgrade priority (see followup-rules.md) or value band (see offer-rules.md).
- Prefer FOLLOWUP over OFFER when risk, ambiguity, or policy constraints exist.

## Tooling Guidance
- Pass `correlationId` as the first parameter to every tool.
- Keep request timeouts short (≤5s) and handle non-200 responses gracefully.
- Trace each tool call via `trace-topic`.

## Output Contract
- The agent should return a single JSON object:
```
{
  "actionsPublished": true,
  "summary": "Short rationale grounded in the rules"
}
```
- `TriageActionEvent` is published for OFFER, OPPORTUNITY, FOLLOWUP, and SPAM. For no-action, only trace nodes are emitted.

## Grounding Rules
- Offers: see offer-rules.md for eligibility, sentiment mapping, fatigue, and VIP handling.
- Opportunities: see opportunity-rules.md for lead scoring, lifecycle, and next steps.
- Follow-ups: see followup-rules.md for prioritization, SLAs, and routing.
- Spam: see spam-heuristics.md for indicators, edge cases, and procedures.

## Examples
- Positive product praise with accessory mention → OFFER (accessory bundle)
- Neutral inquiry on model comparison → OPPORTUNITY (qualify, propose)
- Negative login errors → FOLLOWUP (support route)
- Crypto airdrop solicitation → SPAM

## Final Notes
- Always preserve `correlationId`.
- Keep summaries professional, concise, and policy-compliant.
