"""Body Simulator AI — API.

Educational simulator. Nothing here is a medical prediction.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import health, simulate

app = FastAPI(
    title="Body Simulator AI",
    version="1.0.0",
    description=(
        "Turns natural-language instructions into bounded simulation actions. "
        "Educational prototype — not a diagnostic tool."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["system"])
app.include_router(simulate.router, prefix="/api", tags=["simulation"])


@app.get("/")
async def root() -> dict:
    return {"name": "Body Simulator AI API", "docs": "/docs", "health": "/api/health"}
