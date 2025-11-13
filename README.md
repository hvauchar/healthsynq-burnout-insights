# HealthSynQ LLM Burnout Detection Platform

This repository contains the reference implementation for an employee wellness analytics platform that leverages large language model (LLM) intelligence to detect burnout risk early, surface actionable recommendations, and deliver role-based dashboards for employees, managers, and organizational leaders.

## Solution Goals

- Continuously blend biometric, behavioral, and productivity signals to compute stress indices across mental, work, and organizational dimensions.
- Use privacy-aware LLM orchestration (no autonomous agents) to summarize risk narratives, explain drivers, and tailor interventions.
- Provide a unified dashboard experience with dedicated views for employees, managers, and executives, along with engagement loops via Teams nudges and wellness streaks.
- Deploy on Azure using managed data, compute, and messaging services with guardrails for compliance and observability.

## Repository Layout

```
backend/            # FastAPI service serving stress scores, recommendations, and dashboard APIs
llm-service/        # Lightweight LLM orchestration layer for templated prompts and evaluation
data-pipeline/      # Batch and streaming jobs for ingesting multi-source signals and computing features
frontend/           # React (Vite) dashboard for employee, manager, and organization views
infrastructure/     # Deployment notes, Azure reference architecture, IaC placeholders
docs/               # Solution architecture, workflow specs, dashboards, and data contracts
```

## High-Level Architecture

1. **Data Sources & Ingestion**: Wearables, productivity tools (Teams, Rally, Git), HRIS, and screen-time telemetry land in an Azure Data Lake via Azure Data Factory pipelines and webhook collectors.
2. **Feature Store & Analytics**: Azure Databricks notebooks and Delta tables compute normalized stress features and aggregate wellness scores for individuals and teams.
3. **LLM Insight Service**: A containerized inference microservice (Azure Container Apps / AKS) brokers prompt templates to Azure OpenAI, generating narrative insights, interventions, and nudges without orchestrating autonomous agents.
4. **API Backend**: FastAPI exposes REST and WebSocket endpoints for dashboards, integrates with Cosmos DB/PostgreSQL, caches responses in Azure Redis, and emits events to Event Grid for downstream engagement.
5. **Experience Layer**: A React dashboard offers employee, manager, and org views; Teams bot integrations deliver nudges and gamified streaks; monitoring flows feed Azure Monitor and Application Insights.

See `docs/architecture.md` and `docs/workflow.md` for detailed diagrams and sequence flows.

## Getting Started

> **Note:** Code scaffolding is intentionally lightweight. Replace placeholders with production-ready implementations as you iterate.

### Prerequisites

- Python 3.10+
- Node.js 18+
- Azure subscription with access to Azure OpenAI, Data Factory, and Azure PostgreSQL

### Setup Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Setup LLM Service

```bash
cd llm-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

## Next Steps

- Populate `docs/` with domain-specific data contracts, privacy impact assessments, and prompt evaluation results.
- Integrate Azure Event Grid and Logic Apps for Teams bot nudges.
- Wire up telemetry dashboards in Azure Monitor and Power BI.

Refer to `docs/dashboard.md` for dashboard UI guidance and `infrastructure/azure/architecture.md` for deployment patterns.
