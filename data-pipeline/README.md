# HealthSynQ Data Pipeline

Data ingestion, transformation, and feature engineering workflows that power stress analytics.

## Components

- **Ingestion Jobs**: Capture biometric, calendar, and productivity signals into Azure Data Lake Storage.
- **Feature Engineering**: Compute stress indices, workload balance metrics, and trend aggregates in Delta tables.
- **Scheduler**: Orchestrate Azure Data Factory pipelines or Apache Airflow DAGs for data freshness SLAs.

## Local Simulation

Jobs in `jobs/` contain lightweight Python stubs for simulating data flows. Replace them with production connectors to Rally, GitLab, Microsoft Graph, and wearable APIs.
