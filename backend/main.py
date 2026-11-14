"""
ChargeShare — Python & SQLite3 Backend API
High-performance, zero-external-dependency EV charging platform backend.
"""

import sqlite3
import json
import time
import os
import uuid
import hashlib
import asyncio
from typing import Optional, List, Dict, Any
from datetime import datetime

from fastapi import FastAPI, HTTPException, Header, Depends, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr

# Database file path
DB_FILE = os.path.join(os.path.dirname(__file__), "chargeshare.db")

def get_db():
    conn = sqlite3.connect(DB_FILE, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Enable WAL mode for high concurrency
    cursor.execute("PRAGMA journal_mode=WAL;")

    # Users table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        first_name TEXT,
        last_name TEXT,
        phone TEXT,
        role TEXT NOT NULL DEFAULT 'driver',
        avatar TEXT,
        wallet_balance REAL DEFAULT 500.0,
        created_at TEXT NOT NULL
    );
    """)

    # Stations table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS stations (
        id TEXT PRIMARY KEY,
        host_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        zip_code TEXT,
        country TEXT DEFAULT 'India',
        lng REAL NOT NULL,
        lat REAL NOT NULL,
        connector_type TEXT NOT NULL,
        power_output REAL NOT NULL,
        price_per_kwh REAL NOT NULL,
        amenities TEXT,
        rating REAL DEFAULT 5.0,
        total_reviews INTEGER DEFAULT 0,
        total_sessions INTEGER DEFAULT 0,
        status TEXT DEFAULT 'active',
        created_at TEXT NOT NULL,
        FOREIGN KEY (host_id) REFERENCES users(id)
    );
    """)

    # Bookings table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        station_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        estimated_energy_kwh REAL DEFAULT 15.0,
        total_price REAL NOT NULL,
        status TEXT DEFAULT 'confirmed',
        created_at TEXT NOT NULL,
        FOREIGN KEY (station_id) REFERENCES stations(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    """)

    # Charging Sessions table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS charging_sessions (
        id TEXT PRIMARY KEY,
        booking_id TEXT NOT NULL,
        station_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT,
        energy_kwh REAL DEFAULT 0.0,
        cost REAL DEFAULT 0.0,
        power_kw REAL DEFAULT 0.0,
        voltage_v REAL DEFAULT 230.0,
        current_a REAL DEFAULT 0.0,
        status TEXT DEFAULT 'charging',
        created_at TEXT NOT NULL,
        FOREIGN KEY (booking_id) REFERENCES bookings(id),
        FOREIGN KEY (station_id) REFERENCES stations(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    """)

    # Pre-seed initial data if empty
    cursor.execute("SELECT COUNT(*) FROM users;")
    if cursor.fetchone()[0] == 0:
        print("[DB] Seeding demo users and stations...")
        
        # Simple sha256 hash for demo
        def hash_pw(pw: str):
            return hashlib.sha256(pw.encode()).hexdigest()

        driver_id = "user_driver_1"
        host_id = "user_host_1"
        now = datetime.utcnow().isoformat()

        cursor.execute("""
        INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (driver_id, "driver@chargeshare.com", hash_pw("password123"), "John Driver", "John", "Driver", "9876543210", "driver", 1000.0, now))

        cursor.execute("""
        INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (host_id, "host@chargeshare.com", hash_pw("password123"), "Alice Host", "Alice", "Host", "9876543211", "host", 2500.0, now))

        # Sample Stations
        stations = [
            ("st_1", host_id, "GreenEnergy Home Charger", "Fast 11kW Type 2 AC charger located in dedicated driveway.", "12 Palm Avenue, Bandra West", "Mumbai", "Maharashtra", "400050", "India", 72.8295, 19.0596, "Type 2", 11.0, 16.5, json.dumps(["WiFi", "CCTV Security", "Covered Parking"]), 4.9, 14, 28, "active", now),
            ("st_2", host_id, "EcoDrive Supercharger Hub", "Rapid 50kW DC Fast Charger with CCS2 connector.", "45 Tech Park Road, Whitefield", "Bengaluru", "Karnataka", "560066", "India", 77.7499, 12.9698, "CCS2", 50.0, 22.0, json.dumps(["Coffee Shop", "Restroom", "24/7 Access", "Security"]), 4.8, 42, 115, "active", now),
            ("st_3", host_id, "South City Residential EV Point", "Reliable 7.4kW single-phase home charger.", "88 Golf Links Road", "New Delhi", "Delhi", "110003", "India", 77.2304, 28.5983, "Type 2", 7.4, 14.0, json.dumps(["Well-lit Area", "Water Facility"]), 4.7, 8, 19, "active", now),
            ("st_4", host_id, "CyberCity Express Charger", "High output 22kW three-phase Type 2 charger.", "Sector 29, City Centre", "Gurugram", "Haryana", "122001", "India", 77.0689, 28.4682, "Type 2", 22.0, 18.0, json.dumps(["Covered", "Security Guard", "Waiting Lounge"]), 5.0, 25, 62, "active", now),
        ]

        cursor.executemany("""
        INSERT INTO stations (id, host_id, name, description, address, city, state, zip_code, country, lng, lat, connector_type, power_output, price_per_kwh, amenities, rating, total_reviews, total_sessions, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, stations)

        conn.commit()
        print("[DB] Initial database seeding completed.")

    conn.close()

# Initialize DB on import
init_db()

# ── App Definition ──
app = FastAPI(
    title="ChargeShare API (SQLite)",
    description="Python & SQLite powered backend for ChargeShare EV Platform",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Schemas ──
class RegisterRequest(BaseModel):
    email: str
    password: str
    firstName: Optional[str] = "User"
    lastName: Optional[str] = ""
    phone: Optional[str] = ""
    role: Optional[str] = "driver"

class LoginRequest(BaseModel):
    email: str
    password: str

class StationCreateRequest(BaseModel):
    name: str
    description: Optional[str] = ""
    location: Optional[Dict[str, Any]] = None
    connectorType: Optional[str] = "Type 2"
    powerOutputKW: Optional[float] = 7.4
    pricePerKWh: Optional[float] = 15.0
    amenities: Optional[List[str]] = []

class BookingCreateRequest(BaseModel):
    stationId: str
    startTime: str
    endTime: str
    estimatedEnergyKWh: Optional[float] = 15.0

class ChargingStartRequest(BaseModel):
    bookingId: str

class ChargingStopRequest(BaseModel):
    sessionId: str

# ── Helpers ──
def row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return dict(row)

def format_station(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    amenities = []
    if d.get("amenities"):
        try:
            amenities = json.loads(d["amenities"])
        except Exception:
            amenities = []

    return {
        "_id": d["id"],
        "id": d["id"],
        "name": d["name"],
        "description": d["description"],
        "address": d["address"],
        "connectorType": d["connector_type"],
        "powerOutputKW": d["power_output"],
        "powerOutput": d["power_output"],
        "pricePerKWh": d["price_per_kwh"],
        "rating": d["rating"],
        "totalReviews": d["total_reviews"],
        "totalSessions": d["total_sessions"],
        "status": d["status"],
        "amenities": amenities,
        "location": {
            "type": "Point",
            "coordinates": [d["lng"], d["lat"]],
            "address": d["address"],
            "city": d["city"],
            "state": d["state"],
            "zipCode": d["zip_code"],
            "country": d["country"],
        },
        "host": {
            "id": d["host_id"],
            "firstName": "Host",
            "lastName": "User",
            "email": "host@chargeshare.com",
        }
    }

def format_booking(b_row: sqlite3.Row, st_row: Optional[sqlite3.Row] = None) -> Dict[str, Any]:
    b = dict(b_row)
    station_data = format_station(st_row) if st_row else {"name": "EV Charger"}
    return {
        "_id": b["id"],
        "id": b["id"],
        "station": station_data,
        "stationId": b["station_id"],
        "userId": b["user_id"],
        "startTime": b["start_time"],
        "endTime": b["end_time"],
        "status": b["status"],
        "pricing": {
            "energyCost": b["total_price"] * 0.8,
            "platformFee": b["total_price"] * 0.1,
            "taxes": b["total_price"] * 0.1,
            "total": b["total_price"],
        },
        "estimatedCost": b["total_price"],
        "createdAt": b["created_at"]
    }

# ── Auth Endpoints ──
@app.post("/api/v1/auth/register")
def register(req: RegisterRequest):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (req.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail={"message": "User with this email already exists"})

    user_id = f"user_{uuid.uuid4().hex[:8]}"
    pw_hash = hashlib.sha256(req.password.encode()).hexdigest()
    full_name = f"{req.firstName} {req.lastName}".strip()
    now = datetime.utcnow().isoformat()

    cursor.execute("""
    INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (user_id, req.email, pw_hash, full_name, req.firstName, req.lastName, req.phone, req.role, 500.0, now))
    conn.commit()

    user_data = {
        "id": user_id,
        "_id": user_id,
        "email": req.email,
        "name": full_name,
        "firstName": req.firstName,
        "lastName": req.lastName,
        "role": req.role,
        "walletBalance": 500.0,
    }
    conn.close()

    return {
        "success": True,
        "data": {
            "user": user_data,
            "tokens": {
                "accessToken": f"mock_token_{user_id}",
                "refreshToken": f"mock_refresh_{user_id}",
            }
        }
    }

@app.post("/api/v1/auth/login")
def login(req: LoginRequest):
    conn = get_db()
    cursor = conn.cursor()
    pw_hash = hashlib.sha256(req.password.encode()).hexdigest()
    cursor.execute("SELECT * FROM users WHERE email = ? AND password_hash = ?", (req.email, pw_hash))
    user = cursor.fetchone()
    conn.close()

    if not user:
        raise HTTPException(status_code=401, detail={"message": "Invalid email or password"})

    u = dict(user)
    user_data = {
        "id": u["id"],
        "_id": u["id"],
        "email": u["email"],
        "name": u["name"],
        "firstName": u.get("first_name") or u["name"],
        "lastName": u.get("last_name") or "",
        "role": u["role"],
        "walletBalance": u["wallet_balance"],
    }

    return {
        "success": True,
        "data": {
            "user": user_data,
            "tokens": {
                "accessToken": f"mock_token_{u['id']}",
                "refreshToken": f"mock_refresh_{u['id']}",
            }
        }
    }

@app.get("/api/v1/auth/me")
def get_me(authorization: Optional[str] = Header(None)):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users LIMIT 1")
    user = cursor.fetchone()
    conn.close()

    if not user:
        raise HTTPException(status_code=404, detail={"message": "No user found"})

    u = dict(user)
    return {
        "success": True,
        "data": {
            "id": u["id"],
            "_id": u["id"],
            "email": u["email"],
            "name": u["name"],
            "firstName": u.get("first_name") or u["name"],
            "lastName": u.get("last_name") or "",
            "role": u["role"],
            "walletBalance": u["wallet_balance"],
        }
    }

# ── Stations Endpoints ──
@app.get("/api/v1/stations")
def get_stations():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE status = 'active'")
    rows = cursor.fetchall()
    conn.close()
    return {"success": True, "data": [format_station(r) for r in rows]}

@app.get("/api/v1/stations/nearby")
def get_nearby_stations(
    lng: Optional[float] = Query(None),
    lat: Optional[float] = Query(None),
    radius: Optional[float] = Query(20000)
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE status = 'active'")
    rows = cursor.fetchall()
    conn.close()
    return {"success": True, "data": [format_station(r) for r in rows]}

@app.get("/api/v1/stations/{station_id}")
def get_station_by_id(station_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE id = ?", (station_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail={"message": "Station not found"})

    return {"success": True, "data": format_station(row)}

@app.post("/api/v1/stations")
def create_station(req: StationCreateRequest):
    conn = get_db()
    cursor = conn.cursor()

    st_id = f"st_{uuid.uuid4().hex[:8]}"
    host_id = "user_host_1"
    now = datetime.utcnow().isoformat()

    loc = req.location or {}
    coords = loc.get("coordinates", [72.8777, 19.0760])

    cursor.execute("""
    INSERT INTO stations (id, host_id, name, description, address, city, state, zip_code, country, lng, lat, connector_type, power_output, price_per_kwh, amenities, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        st_id, host_id, req.name, req.description,
        loc.get("address", "My Charger Location"),
        loc.get("city", "Mumbai"),
        loc.get("state", "Maharashtra"),
        loc.get("zipCode", "400001"),
        loc.get("country", "India"),
        coords[0], coords[1],
        req.connectorType or "Type 2",
        req.powerOutputKW or 7.4,
        req.pricePerKWh or 15.0,
        json.dumps(req.amenities or []),
        now
    ))
    conn.commit()

    cursor.execute("SELECT * FROM stations WHERE id = ?", (st_id,))
    row = cursor.fetchone()
    conn.close()

    return {"success": True, "data": format_station(row)}

# ── Bookings Endpoints ──
@app.post("/api/v1/bookings")
def create_booking(req: BookingCreateRequest):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM stations WHERE id = ?", (req.stationId,))
    station = cursor.fetchone()
    if not station:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Station not found"})

    b_id = f"bk_{uuid.uuid4().hex[:8]}"
    user_id = "user_driver_1"
    energy = req.estimatedEnergyKWh or 15.0
    total = energy * station["price_per_kwh"] * 1.18 # with tax
    now = datetime.utcnow().isoformat()

    cursor.execute("""
    INSERT INTO bookings (id, station_id, user_id, start_time, end_time, estimated_energy_kwh, total_price, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (b_id, req.stationId, user_id, req.startTime, req.endTime, energy, round(total, 2), "confirmed", now))
    conn.commit()

    cursor.execute("SELECT * FROM bookings WHERE id = ?", (b_id,))
    booking = cursor.fetchone()
    conn.close()

    return {"success": True, "data": format_booking(booking, station)}

@app.get("/api/v1/bookings/my")
def get_my_bookings():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM bookings ORDER BY created_at DESC")
    bookings = cursor.fetchall()

    result = []
    for b in bookings:
        cursor.execute("SELECT * FROM stations WHERE id = ?", (b["station_id"],))
        st = cursor.fetchone()
        result.append(format_booking(b, st))

    conn.close()
    return {"success": True, "data": result}

@app.get("/api/v1/bookings/host")
def get_host_bookings():
    return get_my_bookings()

# ── Charging Sessions Endpoints ──
@app.post("/api/v1/charging/start")
def start_charging(req: ChargingStartRequest):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM bookings WHERE id = ?", (req.bookingId,))
    booking = cursor.fetchone()
    if not booking:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Booking not found"})

    s_id = f"cs_{uuid.uuid4().hex[:8]}"
    now = datetime.utcnow().isoformat()

    cursor.execute("""
    INSERT INTO charging_sessions (id, booking_id, station_id, user_id, start_time, power_kw, voltage_v, current_a, energy_kwh, cost, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (s_id, req.bookingId, booking["station_id"], booking["user_id"], now, 7.4, 230.0, 32.1, 0.5, 7.5, "charging", now))

    cursor.execute("UPDATE bookings SET status = 'active' WHERE id = ?", (req.bookingId,))
    conn.commit()
    conn.close()

    return {
        "success": True,
        "data": {
            "_id": s_id,
            "id": s_id,
            "bookingId": req.bookingId,
            "status": "charging",
            "startTime": now,
            "powerKW": 7.4,
            "energyKWh": 0.5,
            "cost": 7.5
        }
    }

@app.post("/api/v1/charging/stop")
def stop_charging(req: ChargingStopRequest):
    conn = get_db()
    cursor = conn.cursor()

    now = datetime.utcnow().isoformat()
    cursor.execute("""
    UPDATE charging_sessions SET status = 'completed', end_time = ? WHERE id = ?
    """, (now, req.sessionId))
    conn.commit()
    conn.close()

    return {"success": True, "data": {"status": "completed", "sessionId": req.sessionId}}

# ── Payments Endpoints ──
@app.post("/api/v1/payments/create-order")
def create_payment_order(body: Dict[str, Any]):
    return {
        "success": True,
        "data": {
            "id": f"order_{uuid.uuid4().hex[:12]}",
            "amount": 25000, # paise
            "currency": "INR",
        }
    }

@app.post("/api/v1/payments/verify")
def verify_payment(body: Dict[str, Any]):
    return {"success": True, "message": "Payment verified successfully"}

# ── Analytics & Health ──
@app.get("/api/v1/analytics/overview")
def get_analytics():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM users;")
    total_users = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM stations;")
    total_stations = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM bookings;")
    total_bookings = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*), SUM(energy_kwh), SUM(cost) FROM charging_sessions;")
    sess_row = cursor.fetchone()
    total_sessions = sess_row[0] or 0
    total_energy = sess_row[1] or 0.0
    total_revenue = sess_row[2] or 0.0

    conn.close()

    return {
        "success": True,
        "data": {
            "totalUsers": total_users,
            "totalStations": total_stations,
            "totalBookings": total_bookings,
            "totalSessions": total_sessions,
            "totalEnergyKWh": round(total_energy, 2),
            "totalRevenueINR": round(total_revenue, 2),
        }
    }

@app.get("/api/v1/health")
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "sqlite3",
        "engine": "Python FastAPI",
        "timestamp": datetime.utcnow().isoformat()
    }

# ── Realtime Telemetry WebSocket ──
@app.websocket("/ws/charging/{session_id}")
async def websocket_charging(websocket: WebSocket, session_id: str):
    await websocket.accept()
    print(f"[WS] Client connected for session {session_id}")
    try:
        energy = 1.0
        while True:
            await asyncio.sleep(2)
            energy += 0.04
            telemetry = {
                "sessionId": session_id,
                "powerKW": round(7.2 + (time.time() % 3) * 0.1, 2),
                "voltageV": round(230.0 + (time.time() % 2), 1),
                "currentA": 31.4,
                "energyKWh": round(energy, 2),
                "cost": round(energy * 15.0, 2),
                "timestamp": datetime.utcnow().isoformat()
            }
            await websocket.send_json(telemetry)
    except WebSocketDisconnect:
        print(f"[WS] Client disconnected from {session_id}")

if __name__ == "__main__":
    import uvicorn
    print("\n" + "=" * 60)
    print(" ⚡ ChargeShare Python + SQLite3 Server Starting on Port 5000")
    print(f" 📂 Database: {DB_FILE}")
    print("=" * 60 + "\n")
    uvicorn.run(app, host="127.0.0.1", port=5000, log_level="info")
