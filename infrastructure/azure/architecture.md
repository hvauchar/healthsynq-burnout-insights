# Azure Deployment Blueprint

## Core Services

- **Azure Kubernetes Service**: Hosts FastAPI backend and LLM service containers with managed identity and auto-scale.
- **Azure Container Registry**: Stores container images built via GitHub Actions workflows.
- **Azure PostgreSQL Flexible Server**: Persists dashboards, interventions, and telemetry snapshots.
- **Azure Redis Cache**: Accelerates dashboard reads and stores wellness streak counters.
- **Azure Data Factory**: Orchestrates ingestion pipelines from wearables, Teams, Rally, and GitLab APIs.
- **Azure Databricks**: Performs feature engineering and feeds Azure Feature Store.
- **Azure Event Grid + Logic Apps**: Dispatches Teams bot notifications and email digests.
- **Azure OpenAI**: Provides managed LLM inference with private endpoint.

## Security & Governance

- Use Azure AD workload identities for service-to-service authentication.
- Enforce VNET integration with private endpoints for OpenAI, PostgreSQL, and Redis.
- Store secrets in Azure Key Vault; mount via CSI driver in AKS.
- Enable Defender for Cloud and log policies via Azure Policy assignments.

## CI/CD Outline

1. GitHub Actions multi-stage workflow builds Docker images, runs tests, and pushes to ACR.
2. Deploy to AKS via `kubectl` or GitOps (Flux) with environment-specific manifests.
3. Terraform or Bicep templates manage infrastructure provisioning under `infrastructure/`.
