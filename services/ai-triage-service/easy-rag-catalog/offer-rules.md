# Offer Assignment Rules

These rules guide when and how the AI should recommend assigning an offer in response to customer feedback. The goal is to maximize relevance and conversion while avoiding fatigue or inappropriate incentives.

## Tooling constraints (MANDATORY)

- You MUST use tools to operate. Do not fabricate or assume offers.
- To assign an offer, FIRST call `listOfferCatalog()` to fetch existing offers, THEN call `assignOffer(customerEmail, offerCode, reason, [customerId], [customerName])`.
- When assigning an offer, you MUST provide a short human-readable `reason` explaining why the offer matches the situation.
- If the feedback indicates distress or confusion, pair OFFER with a `createFollowupTask(...)` so a human can inform the customer about the offer.
- The `correlationId` is sourced automatically from tracing context; do not pass it as a parameter.

## Principles

1. Relevance first: match offers to the product or topic mentioned in the feedback.
2. Sentiment-aware: higher-value offers for highly positive sentiment; lighter touch for neutral; avoid incentives for negative sentiment unless combined with a follow-up.
3. Avoid duplicates: prevent repeated offers to the same customer within a cooling window.
4. Preserve correlation: all emitted events must carry the same `correlationId`.
5. Compliance: never suggest offers that conflict with customer preferences or opt-outs.

## Dynamic Catalog (MANDATORY)

- The offer catalog is dynamic and may change over time. You MUST call `listOfferCatalog()` and select an offer returned by that tool.
- Do NOT hardcode offer codes or assume availability; always choose from the current catalog response.
- If the catalog includes attributes like `discountPercent`, map to the closest band using the Sentiment Mapping guidance below.

## Eligibility Criteria

- The customer is not flagged as SPAM or disqualified by policy.
- The customer did not receive the same offer in the last 30 days.
- The offer is active and has available allocation (budget/quota not exceeded).
- The product family in feedback matches the offer's category, or the offer is category-agnostic.
- If the customer has an open negative case, prefer a follow-up task instead of an offer unless feedback indicates recovery.

## Sentiment Mapping (to discount band)

- Positive (rating ≥ 4):
  - Prefer mid value (~20–30% discount) from the catalog.
  - If VIP or strong cross-sell signal, consider higher (~40%) if available and compliant.
- Neutral (rating 3 or missing):
  - Prefer low value (~10–20%) with educational tone.
- Negative (rating ≤ 2):
  - Prefer FOLLOWUP. Only consider low (~10%) with remediation notes and clear policy allowance.

## Offer Selection Heuristics (grounded on catalog)

1. If product is explicitly referenced, prefer an offer with the same `productCategory`.
2. If no product is referenced, keep messaging generic; choose a low-to-mid discount from the catalog depending on sentiment.
3. For repeat customers with recent purchases, prefer complementary accessories.
4. For inactive customers (no purchase in 6+ months), prefer reactivation offers (free shipping, small credit).
5. Respect price anchoring: avoid steep discounts (e.g., ≥40%) if it would undercut a recent purchase (<14 days).

## Rotation and Fatigue Management

- Do not present the same `offerCode` to a customer more than once in a 30-day window.
- Limit total offers per customer to at most 2 per rolling 30 days.
- If multiple offers are eligible, rotate among distinct categories to avoid monotony.
- Track outcomes; deprioritize offers with poor performance for the same segment.

## VIP Handling

- VIP customers (top 5% LTV or special tiers) may receive:
  - Earlier access to new bundles.
  - Slightly higher value offers.
  - Personalized messaging that references loyalty status.
- Avoid over-incentivizing; ensure margins remain positive unless retention risk is high.

## Messaging Guidelines

- Keep the summary concise; highlight relevance to the feedback topic.
- Reason field is REQUIRED and must reference the customer's feedback context (product/topic + short quote/keyword). Example format: `"Offer <offerCode> selected due to feedback '<quote>' mentioning <product/topic>."`
- Avoid implying culpability when sentiment is neutral/positive.
- For cross-sell, emphasize value and compatibility with owned products.

## Examples

1. Feedback: "Love the battery life on Model X headphones!"
   - Action: OFFER
   - Offer: Best matching catalog offer (~20% discount)
   - Rationale: Offer selected from catalog due to feedback 'Love the battery life on Model X headphones' mentioning Model X; positive sentiment and category match.

2. Feedback: "The phone camera is decent, but I'm not sure about accessories."
   - Action: OFFER
   - Offer: Best matching catalog offer (~10% discount)
   - Rationale: Offer selected from catalog due to feedback 'not sure about accessories' indicating exploratory interest; neutral sentiment.

3. Feedback: "Terrible app experience; keeps crashing."
   - Action: FOLLOWUP (not OFFER)
   - Rationale: Negative sentiment. Address issues before incentives.

4. Feedback: "I'm a long-time member; any loyalty perks?"
   - Action: OFFER
   - Offer: VIP-exclusive perk or early access.
   - Rationale: VIP status; engagement; positive outlook.

## Edge Cases

- If product category is unknown and sentiment is positive, use a safe, category-agnostic perk (e.g., free shipping).
- If the customer recently received an offer (within 7 days), skip OFFER unless new product line is referenced.
- For mixed feedback (positive on product A, negative on service B), prefer FOLLOWUP for B; consider OFFER only for A if confidence is high.

## Data Requirements for TriageActionEvent (OFFER)

- `correlationId`: required; inherited from ingest.
- `actionType`: `OFFER`.
- `summary`: brief human-readable rationale.
- `details` map should include when available:
  - `offerCode`: chosen offer identifier.
  - `productCategory`: category match if applicable.
  - `segment`: optional segment label (e.g., VIP, reactivation).
  - `cooldownDays`: number of days before the same offer can be shown again.

## Compliance and Opt-outs

- Honor marketing opt-out flags; do not set `OFFER` if customer is opted out.
- If jurisdiction requires explicit consent, ensure proof of consent exists; otherwise, prefer FOLLOWUP.

## Metrics and Feedback Loop

- Track conversions by `offerCode`, segment, and product category.
- Feed performance metrics back into the selection heuristic periodically.
- Adjust rotation and fatigue thresholds based on observed engagement.

## Failure Modes

- If offer allocation is exhausted, fall back to a different offer or skip.
- If the system cannot determine eligibility, skip OFFER and prefer FOLLOWUP.

## Final Notes

- When in doubt between similar offers, choose the one with better recent CTR for the segment.
- Keep event payloads compact and consistent to aid downstream services.
