# HealthSynQ Architecture Overview

## End-to-End Flow

```
Wearables + Productivity Tools + HRIS
        │
        ▼
Azure Data Factory ➜ Azure Data Lake ➜ Azure Databricks Feature Engineering ➜ Delta Tables / Azure Feature Store
        │                                                              │
        │                                                              ├── Batch aggregates for dashboards
        │                                                              └── Real-time features via Event Hubs
        ▼
HealthSynQ LLM Service (AKS / Container Apps) ──► Azure OpenAI (text-davinci / gpt-4o-mini)
        │
        ▼
HealthSynQ API (FastAPI on AKS) ──► Azure PostgreSQL + Redis Cache
        │
        ├── REST / WebSocket dashboards (React)
        ├── Teams Bot Nudges (Azure Bot Service + Logic Apps)
        └── Telemetry to Azure Monitor / App Insights
```

## Component Responsibilities

- **Data Pipeline**: Schedule ingestion, enforce schema contracts, compute stress indices, and maintain historical baselines.
- **LLM Service**: Assemble prompts, call Azure OpenAI, redacts PII, and enforce guardrails such as max tokens and content filters.
- **Backend API**: Merge feature store metrics with LLM narratives, expose role-based APIs, and push events for engagement workflows.
- **Frontend Dashboard**: React/Vite UI with routes for employee, manager, and org leaders, backed by hook-driven API clients and component library (e.g., Chakra UI or custom design system).
- **Engagement Layer**: Teams bot, email digests, and mobile notifications orchestrated via Azure Logic Apps and Event Grid.

## Deployment Blueprint (Azure)

- **Application tier**: Azure Kubernetes Service with managed identity, pod-managed secrets via Key Vault CSI driver.
- **Data tier**: Azure Data Lake Gen2, Azure Databricks, Azure Synapse for advanced analytics, Azure PostgreSQL for transactional reads, Azure Cosmos DB optional for document-centric insights.
- **Observability**: Azure Monitor, App Insights, Log Analytics workspace, dashboards with Power BI.
- **Security**: Azure AD authentication, Private Link for OpenAI, network security groups per tier, RBAC across services.
