from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Dict, Any

class RecommendationService:
    @staticmethod
    async def get_recommended_stations(db: AsyncIOMotorDatabase, lat: float, lng: float, limit: int = 5) -> List[Dict[str, Any]]:
        cursor = db.stations.find({"status": "active"}).sort("rating", -1).limit(limit)
        stations = await cursor.to_list(length=limit)
        for s in stations:
            s["_id"] = str(s["_id"])
            if "host" in s:
                s["host"] = str(s["host"])
        return stations
