from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class LocationData(BaseModel):
    type: str = Field(default="Point")
    coordinates: List[float] = Field(default_factory=list, description="[longitude, latitude]")


class StationAnalytics(BaseModel):
    station_id: str = Field(..., description="Station identifier")
    name: str = Field(default="", description="Station name")
    location: Optional[LocationData] = Field(default=None, description="GeoJSON location")
    total_sessions: int = Field(default=0, description="Total completed sessions")
    total_revenue: float = Field(default=0.0, description="Total revenue in INR")
    total_energy_kwh: float = Field(default=0.0, description="Total energy delivered")
    avg_session_duration_min: float = Field(default=0.0, description="Average session duration in minutes")
    avg_rating: float = Field(default=0.0, description="Average user rating")
    peak_hours: List[int] = Field(default_factory=list, description="Peak usage hours (0-23)")
    utilization_rate: float = Field(default=0.0, description="Utilization rate 0.0-1.0")
    revenue_trend: List[Dict[str, float]] = Field(
        default_factory=list, description="Revenue trend [{date, revenue}, ...]"
    )


class StationRecommendation(BaseModel):
    station_id: str = Field(..., description="Station identifier")
    name: str = Field(default="", description="Station name")
    distance_km: float = Field(default=0.0, description="Distance from user in km")
    rating: float = Field(default=0.0, description="Average rating")
    price_per_kwh: float = Field(default=0.0, description="Price per kWh in INR")
    available: bool = Field(default=False, description="Currently available")
    connector_type: str = Field(default="", description="Connector type (Type2, CCS, CHAdeMO, etc.)")
    power_kw: float = Field(default=0.0, description="Power output in kW")
    score: float = Field(default=0.0, description="Recommendation score 0-100")
    reasons: List[str] = Field(default_factory=list, description="Reasons for recommendation")
