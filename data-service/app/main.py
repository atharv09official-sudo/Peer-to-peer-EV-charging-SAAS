import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from app.routers import analytics, recommendations, reports

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/chargeshare")
SERVICE_PORT = int(os.getenv("SERVICE_PORT", "8000"))


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage MongoDB connection lifecycle."""
    app.state.mongo_client = AsyncIOMotorClient(MONGODB_URI)
    app.state.db = app.state.mongo_client.get_default_database()
    # Verify connection
    try:
        await app.state.mongo_client.admin.command("ping")
        print("✅ Connected to MongoDB")
    except Exception as e:
        print(f"⚠️ MongoDB connection warning: {e}")
    yield
    # Shutdown
    app.state.mongo_client.close()
    print("🔌 MongoDB connection closed")


app = FastAPI(
    title="ChargeShare Data Service",
    description="Analytics, Recommendations & Forecasting for the ChargeShare P2P EV Charging Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
app.include_router(recommendations.router, prefix="/recommendations", tags=["Recommendations"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])


@app.get("/", tags=["Health"])
async def root():
    return {"service": "ChargeShare Data Service", "status": "running", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
async def health_check():
    try:
        await app.state.mongo_client.admin.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return {"status": "healthy", "database": db_status}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=SERVICE_PORT, reload=True)
