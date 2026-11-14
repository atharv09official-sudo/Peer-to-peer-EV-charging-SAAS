from fastapi import APIRouter, Request

router = APIRouter()

@router.get("/summary")
async def get_summary_report(request: Request):
    return {
        "status": "success",
        "report": "ChargeShare Monthly Performance Report",
        "data": {
            "uptime_percent": 99.8,
            "carbon_offset_kg": 4250,
            "active_hosts": 42,
            "active_drivers": 180,
        }
    }
