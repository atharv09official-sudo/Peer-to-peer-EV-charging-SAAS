from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class PlatformStats(BaseModel):
    total_users: int = Field(default=0, description="Total registered users")
    total_stations: int = Field(default=0, description="Total charging stations")
    total_sessions: int = Field(default=0, description="Total charging sessions completed")
    total_revenue: float = Field(default=0.0, description="Total platform revenue in INR")
    active_sessions: int = Field(default=0, description="Currently active charging sessions")


class RevenueData(BaseModel):
    date: str = Field(..., description="Date string (YYYY-MM-DD or YYYY-MM)")
    revenue: float = Field(default=0.0, description="Revenue for this period")
    sessions_count: int = Field(default=0, description="Number of sessions in this period")


class UsagePattern(BaseModel):
    hour: int = Field(..., ge=0, le=23, description="Hour of day (0-23)")
    day_of_week: int = Field(..., ge=0, le=6, description="Day of week (0=Monday, 6=Sunday)")
    session_count: int = Field(default=0, description="Number of sessions")
    avg_energy_kwh: float = Field(default=0.0, description="Average energy consumed in kWh")


class StationPerformance(BaseModel):
    station_id: str = Field(..., description="Station identifier")
    station_name: str = Field(..., description="Station display name")
    total_sessions: int = Field(default=0, description="Total sessions at this station")
    total_revenue: float = Field(default=0.0, description="Total revenue generated")
    avg_rating: float = Field(default=0.0, description="Average user rating")
    total_energy_kwh: float = Field(default=0.0, description="Total energy delivered in kWh")
    utilization_rate: float = Field(default=0.0, description="Utilization rate 0.0-1.0")


class TopStation(BaseModel):
    station_id: str = Field(..., description="Station identifier")
    station_name: str = Field(..., description="Station display name")
    metric_value: float = Field(..., description="Value of the ranked metric")
    rank: int = Field(..., description="Rank position")


class StationEarning(BaseModel):
    station_id: str
    station_name: str
    earnings: float
    sessions: int


class HostEarningsReport(BaseModel):
    host_id: str = Field(..., description="Host user identifier")
    host_name: str = Field(default="", description="Host display name")
    total_earnings: float = Field(default=0.0, description="Total earnings across all stations")
    total_sessions: int = Field(default=0, description="Total sessions across all stations")
    avg_session_revenue: float = Field(default=0.0, description="Average revenue per session")
    stations: List[StationEarning] = Field(default_factory=list, description="Breakdown by station")


class DateRangeParams(BaseModel):
    start_date: Optional[date] = Field(default=None, description="Start date for filtering")
    end_date: Optional[date] = Field(default=None, description="End date for filtering")


class SessionStats(BaseModel):
    avg_duration_min: float = Field(default=0.0)
    avg_energy_kwh: float = Field(default=0.0)
    avg_cost: float = Field(default=0.0)
    total_sessions: int = Field(default=0)


class PlatformSummary(BaseModel):
    stats: PlatformStats
    session_stats: SessionStats
    top_stations: List[TopStation] = Field(default_factory=list)
    revenue_trend: List[RevenueData] = Field(default_factory=list)
