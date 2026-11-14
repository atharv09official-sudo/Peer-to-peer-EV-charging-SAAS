from fastapi import APIRouter, Request, Query
from app.services.recommendation import RecommendationService

router = APIRouter()

@router.get("/")
async def get_recommendations(
    request: Request,
    lat: float = Query(default=19.0760),
    lng: float = Query(default=72.8777),
    limit: int = Query(default=5)
):
    db = request.app.state.db
    return await RecommendationService.get_recommended_stations(db, lat, lng, limit)
