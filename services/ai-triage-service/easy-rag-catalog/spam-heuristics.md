# Spam Heuristics and Safety Rules

The following guidance helps the AI identify SPAM/abusive/irrelevant feedback and avoid triggering downstream actions unless appropriate. When in doubt, do not publish action events; emit a trace entry describing the decision.

## Core Principles

1. Precision over recall: avoid false positives that generate actions for SPAM.
2. Respect privacy and platform policies; sanitize PII where possible.
3. Preserve `correlationId` in any trace events even if classified as SPAM.
4. Do not engage with harmful content; prefer no-action and log.
5. Keep decisions explainable and auditable.

## Indicators of SPAM

- Repeated or near-duplicate messages from the same source within minutes.
- Nonsense text, random characters, or obvious ad copy.
- Unrelated solicitations (crypto, adult content, phishing keywords).
- Excessive links, suspicious domains, or link shorteners in bulk.
- Extreme profanity/abuse without any product reference.
- Automated patterns (same phrase across many users/correlationIds).

## Contextual Clues

- Feedback with no mention of products or services and no coherent sentiment.
- Mismatch between known customer profile and provided identifiers.
- Sudden spike in identical submissions across many correlationIds.
- Off-hours bursts from same IP/device beyond normal activity baselines.

## Decision Guidelines

- If two or more strong SPAM indicators are present: classify as `SPAM`.
- If content has one indicator but includes legitimate product references: treat as non-SPAM and proceed with caution (prefer FOLLOWUP over OFFER).
- If content is entirely harmful or abusive: classify as `SPAM` and do not trigger actions.
- If uncertainty is high and there is a weak product signal: prefer FOLLOWUP to validate.

## Safety Nets

- Publish a `TriageActionEvent` with `actionType: "SPAM"` when SPAM is confirmed via the `markAsSpam()` tool. Tracing attributes (branch/parent span) are populated by the system automatically; no action is required from the LLM.
- After marking SPAM, take no other actions (no offers, opportunities, or follow-ups).
- Consider rate limiting or blacklisting (future enhancement).
- Maintain a rolling window to suppress identical SPAM submissions.

## Examples (Classify as SPAM)

1. "Buy followers now!! http://shady.example" → SPAM (solicitation, link)
2. "asdfghjkl" → SPAM (nonsense)
3. "Congrats! Claim crypto airdrop" → SPAM (phishing/crypto solicitation)
4. "XXX content click here" with no product mention → SPAM
5. 20 copies of "Promo code here" in 60 seconds → SPAM

## Examples (Not SPAM)

1. "Worst product ever!!! You suck!!!" → Likely FOLLOWUP (abusive but relevant; not SPAM)
2. "Please fix my order #1234" → FOLLOWUP
3. "Any deals on model Z?" → OFFER or OPPORTUNITY (if discovery needed)

## Edge Cases

- Short replies like "ok" or "thanks": treat as neutral, not SPAM.
- Mixed content: if any meaningful product mention exists, prefer FOLLOWUP.
- Multi-language: detect non-Latin scripts; not SPAM by default unless other signals present.
- Copy-paste of legitimate content from another user: evaluate intent; not automatically SPAM.

## Operational Signals (Optional Future)

- Maintain a domain/IP reputation list.
- Track per-customer anomaly scores.
- Introduce a SPAM confidence field in Trace for analytics.
- Integrate with WAF/bot detection telemetry.

## Procedures

1. On suspected SPAM with ≥2 indicators:
   - Classify as `SPAM`.
   - Emit a `TraceMessage` describing indicators.
   - Do not emit `TriageActionEvent`.
2. On borderline cases with 1 indicator and weak product context:
   - Prefer FOLLOWUP with request for clarification.
   - Keep language neutral and non-accusatory.
3. On abusive language but product context present:
   - Not SPAM; route to FOLLOWUP with de-escalation guidance.

## Content Handling and Privacy

- Do not echo offensive language into summaries.
- Redact URLs and PII from any trace or task summaries unless required for remediation.
- Respect deletion/erasure requests under applicable regulations.

## Metrics and Monitoring

- Track SPAM classification rate over time.
- Monitor false positive/negative samples through periodic review.
- Maintain dashboards for spikes by source, domain, or campaign.

## Governance

- Keep the heuristic list versioned; record changes with rationale.
- Allow manual overrides by authorized operators with audit logs.
- Periodically calibrate AI SPAM judgments with human review.

## Failure Modes and Recovery

- If the classifier is unavailable, fall back to conservative rules (no OFFER on ambiguous content).
- If SPAM flooded channels, temporarily raise thresholds; enable rate limits.

## Final Notes

- Prefer conservative handling: no offer for SPAM-like content.
- Keep payloads minimal and never echo offensive text into action summaries.
- Always preserve `correlationId` in emitted traces for observability.
