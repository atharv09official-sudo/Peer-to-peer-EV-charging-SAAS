from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Dict, Any

class AnalyticsService:
    @staticmethod
    async def get_overview_stats(db: AsyncIOMotorDatabase) -> Dict[str, Any]:
        total_users = await db.users.count_documents({})
        total_stations = await db.stations.count_documents({})
        total_bookings = await db.bookings.count_documents({})
        total_sessions = await db.chargingsessions.count_documents({})

        pipeline = [
            {"$match": {"status": "completed"}},
            {"$group": {"_id": None, "totalEnergy": {"$sum": "$energyConsumedKWh"}, "totalRevenue": {"$sum": "$cost"}}}
        ]
        agg_result = await db.chargingsessions.aggregate(pipeline).to_list(1)
        energy = agg_result[0]["totalEnergy"] if agg_result else 0
        revenue = agg_result[0]["totalRevenue"] if agg_result else 0

        return {
            "total_users": total_users,
            "total_stations": total_stations,
            "total_bookings": total_bookings,
            "total_sessions": total_sessions,
            "total_energy_kwh": round(energy, 2),
            "total_revenue_inr": round(revenue, 2),
        }
