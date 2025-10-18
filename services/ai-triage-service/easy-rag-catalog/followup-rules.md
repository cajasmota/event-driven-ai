# Follow-up Prioritization Rules

This document defines when to create and how to prioritize Follow-up tasks in response to customer feedback. The goal is to ensure timely human intervention for issues, questions, or ambiguities that automation cannot resolve safely.

- You MUST use tools to operate. To create a task, call `createFollowupTask(assignedTo, priority, notes, [customerId], [customerEmail], [customerName])`.
- The `correlationId` is sourced automatically from tracing context; do not pass it as a parameter.
- Provide concise `notes` stating the purpose of the call/email and context.
- Pair FOLLOWUP with OFFER or OPPORTUNITY when appropriate to ensure a human informs the customer or advances the sale.

## When to create a follow-up

- Customer expresses confusion, dissatisfaction, or requests help.
- A human touch is required to confirm details or close a sale.
- As a companion to other actions (e.g., inform customer about an assigned offer, or schedule discovery for an opportunity).
- Negative sentiment (rating ≤ 2) regardless of product.
- Ambiguous or conflicting feedback that automation cannot classify confidently.
- Requests for help, support, or returns (e.g., "please fix", "need help", "refund").
- Potential regulatory complaints (billing, privacy, safety) — must trigger follow-up.
- Product defects or service incidents reported by multiple customers.
- Repeated neutral feedback indicating friction points (e.g., onboarding confusion).

## When Not to Create a Follow-up

- Feedback is clearly SPAM (use SPAM heuristics; do not create tasks).
- Positive feedback with no action requested (consider OFFER or none).
- Duplicate submissions for the same `correlationId` where an active task exists.
- Issues that self-resolve during the flow (rare; confirm with context).

## Priority Schema (P1–P4)

- P1 (Critical): Safety, security, legal, outage, or VIP with severe impact.
  - SLA: First touch within 2 business hours.
  - Example: "Battery exploded", "Unauthorized charge", "App leak of personal data".
- P2 (High): Severe product/service problem blocking usage or purchase.
  - SLA: 1 business day.
  - Example: "Payment fails repeatedly", "Device won't start".
- P3 (Normal): General dissatisfaction, usability issues, non-blocking requests.
  - SLA: 3 business days.
  - Example: "Shipping slower than expected", "Feature confusing".
- P4 (Low): Suggestions, minor feedback, low-impact queries.
  - SLA: 5 business days.
  - Example: "Dark mode would be nice".

## VIP and LTV Considerations

- Upgrade one priority level for VIP customers (top 5% LTV or designated tiers).
- Consider recent purchase amounts and churn risk; escalate if retention is at stake.
- Avoid de-escalating P1 issues even if customer is not VIP.

## Assignment Guidelines

- Route by product category or service domain (e.g., Payments, Shipping, Mobile App).
- For regulatory or legal issues, route to Compliance immediately (P1 only).
- Avoid assigning the same agent multiple concurrent P1s; enforce fair distribution.
- If a previous agent handled the same `correlationId`, prefer re-assignment to maintain context.

## Task Content Requirements

- `correlationId`: required; inherited from ingest.
- `summary`: concise, 1–2 sentences capturing the user's issue or need.
- `priority`: P1–P4 as defined above.
- `assignedTo` or `queue`: responsible group or agent (if known).
- `nextStep`: explicit human action (call, email, investigate logs, issue refund request).
- `context`: optional minimal fields (customerId, product, rating) if available.

## SLA Tracking

- Include `creationTimestamp` in the task entity.
- Downstream systems should compute elapsed time to measure SLA adherence.
- Emit `TraceMessage` type `ACTION_PUBLISH` when task is created and `ACTION_COMPLETE` when resolved.

## Decision Matrix (Simplified)

| Sentiment | Context Clarity | VIP | Action |
| --- | --- | --- | --- |
| Negative | Clear issue | Any | FOLLOWUP (P2), or P1 if safety/compliance |
| Negative | Ambiguous | Any | FOLLOWUP (P2), request details |
| Neutral | Ambiguous friction | VIP | FOLLOWUP (P3) |
| Neutral | Ambiguous friction | Non-VIP | FOLLOWUP (P3/P4) |
| Positive | Help requested | Any | FOLLOWUP (P3) |
| SPAM | Any | Any | No Follow-up |

## Examples

1. "App crashes every time I try to pay" (rating 1)
   - Priority: P2
   - Next step: Contact user for logs; create internal bug ticket.
   - Notes: If multiple similar cases appear, escalate to incident response.
   - Example notes: "Follow-up created due to feedback 'App crashes every time I try to pay' indicating crash on payment; request crash logs and reproduce."

2. "Charged twice for my order" (rating 2)
   - Priority: P1 for payments/compliance.
   - Next step: Validate transaction IDs; initiate refund if confirmed.
   - Notes: Notify Compliance for audit trail.
   - Example notes: "Follow-up created due to feedback 'Charged twice for my order'; verify transactions and initiate refund; involve Compliance."

3. "Love the product, but can't find feature X"
   - Priority: P3
   - Next step: Send quick guide; offer short onboarding call if desired.
   - Notes: Consider UX improvement ticket.
   - Example notes: "Follow-up created due to feedback 'can't find feature X'; send guide to feature X and offer 15-min onboarding."

4. "Your service is a scam!" with no product reference
   - Priority: P2 (if legitimate account) or SPAM if indicators present.
   - Next step: Verify identity; request details. If SPAM, do not create task.
   - Example notes: "Follow-up created due to feedback 'Your service is a scam!'; verify identity and request concrete details; assess SPAM indicators before proceeding."

## Edge Cases

- Multi-language feedback: attempt detection; if unclear, follow up to confirm details.
- Conflicting signals (positive rating, negative comment): prefer FOLLOWUP (P3).
- Incomplete identifiers: create task with minimal context; enrich when available.
- Customer requests deletion or privacy inquiry: FOLLOWUP (P1) → Privacy team.

## Escalation Policy

- If a P2 is not acknowledged within SLA, auto-escalate to P1 queue.
- Notify on-call manager for P1 breaches.
- Allow manual escalation by agents with reason codes.

## De-duplication

- If another open task exists for the same `correlationId`, avoid creating a new one.
- If the same customer reports identical issue within 24 hours, link to existing task.

## Communications Guidelines

- Keep responses empathetic, concise, and solution-oriented.
- Avoid making commitments that require approval before confirmation.
- Do not echo offensive language; summarize neutrally.

## Data Privacy

- Do not include sensitive PII beyond what is necessary to act.
- Redact tokens, full card numbers, or secrets in summaries.
- Follow data retention policies for task records.

## Failure Modes

- If routing fails, default to a general support queue (P3) and notify ops.
- If priority cannot be determined, default to P3 and request details.

## Final Notes

- FOLLOWUP is the safe default when automation confidence is low.
- Review outcomes quarterly to adjust prioritization rules based on resolution times and satisfaction scores.
