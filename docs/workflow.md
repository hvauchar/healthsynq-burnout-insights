# HealthSynQ Workflow Specification

## Stress Insight Generation

1. **Signal Ingestion**
   - Wearables stream heart rate, HRV, sleep, and step data every 15 minutes.
   - Productivity sources (Teams, Rally, Git) post activity snapshots hourly.
   - Screen time and application usage collected via endpoint agents daily.
2. **Feature Engineering**
   - Databricks notebooks compute normalized stress indices: physiological, workload, engagement.
   - Features written to Delta tables and published to Azure Feature Store for API consumption.
3. **LLM Prompt Assembly**
   - Backend gathers latest features, anonymizes sensitive markers, and builds structured prompt payload.
   - LLM service merges payload with `prompts/insight_template.md` to form final prompt.
4. **LLM Inference**
   - Azure OpenAI responds with narrative insights and prioritized interventions.
   - Service validates responses against guardrails (tone, forbidden content, token limits).
5. **Output Distribution**
   - API persists insights to PostgreSQL, updates caches, and triggers Event Grid events.
   - Dashboards consume REST endpoints; Teams bot subscribes to notifications for nudges.

## Engagement Loop

- Nudges triggered when stress score crosses thresholds or interventions remain un-actioned for >24h.
- Wellness streak logic maintained via Redis counters and surfaced on dashboards.
- Feedback ("Was this helpful?") captured in telemetry and reinjected into prompt payload for personalization.

## Privacy & Compliance

- Personally identifiable data remains within employee-specific scopes; manager/org views use anonymized aggregations.
- All LLM requests use data redaction and purpose-limited retention (transactional cache cleared every 24h).
