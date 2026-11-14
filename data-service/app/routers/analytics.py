from fastapi import APIRouter, Request
from app.services.analytics import AnalyticsService
from app.services.forecasting import ForecastingService

router = APIRouter()

@router.get("/overview")
async def get_overview(request: Request):
    db = request.app.state.db
    return await AnalyticsService.get_overview_stats(db)

@router.get("/forecast")
async def get_forecast():
    return ForecastingService.forecast_peak_hours()
