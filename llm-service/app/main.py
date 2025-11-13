from fastapi import FastAPI

from llm_service.pipeline import generate_insights

app = FastAPI(title="HealthSynQ LLM Service", version="0.1.0")


@app.post("/insights")
def create_insights(payload: dict) -> dict:
    return generate_insights(payload)
