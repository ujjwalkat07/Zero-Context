"""FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import close_pool, init_db
from routes import auth_router, dashboard_router, keys_router, memories_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield
    close_pool()


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="User account & SDK API key service for Zero-Context.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(keys_router)
app.include_router(memories_router)
