from fastapi import FastAPI

from app.api.routes import router as api_router

app = FastAPI(title="HealthSynQ API", version="0.1.0")

app.include_router(api_router, prefix="/api")


@app.get("/")
def root() -> dict[str, str]:
    return {
        "message": "HealthSynQ API running. Try /health or /api/employee/<id>/stress"
    }


@app.get("/health", tags=["health"])
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}
