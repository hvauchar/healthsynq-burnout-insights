# HealthSynQ LLM Service

Orchestrates templated prompts and routes requests to managed LLM endpoints (Azure OpenAI / OpenAI) without relying on autonomous agent chains.

## Responsibilities

- Compose prompts using structured context from the feature store and behavioral signals.
- Call hosted LLM endpoints with guardrails, redaction, and rate limiting.
- Return normalized insights, interventions, and nudges for downstream APIs.

## Local Development

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
