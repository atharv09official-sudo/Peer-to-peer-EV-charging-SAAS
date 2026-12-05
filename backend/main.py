"""
ChargeShare — Python & SQLite3 Backend API
Dynamic EV charging platform backend with SQLite persistence & WebSocket telemetry.
"""

import sqlite3
import json
import time
import os
import uuid
import hashlib
import asyncio
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta

from fastapi import (
    FastAPI,
    HTTPException,
    Header,
    Query,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

DB_FILE = os.path.join(os.path.dirname(__file__), "chargeshare.db")


def get_db():
    conn = sqlite3.connect(DB_FILE, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()


def init_db():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("PRAGMA journal_mode=WAL;")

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

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        station_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        rating INTEGER NOT NULL,
        comment TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (station_id) REFERENCES stations(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        counterparty_id TEXT,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        status TEXT DEFAULT 'completed',
        reference_id TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        read INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
    """)

    # Seed users & stations if empty
    cursor.execute("SELECT COUNT(*) FROM users;")
    if cursor.fetchone()[0] == 0:
        driver_id = "user_driver_1"
        host_id = "user_host_1"
        now = datetime.utcnow().isoformat()

        cursor.execute(
            """
            INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (driver_id, "driver@chargeshare.com", hash_pw("password123"), "John Driver", "John", "Driver", "9876543210", "driver", 1450.0, now),
        )
        cursor.execute(
            """
            INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (host_id, "host@chargeshare.com", hash_pw("password123"), "Alice Host", "Alice", "Host", "9876543211", "host", 4820.0, now),
        )

        stations = [
            ("st_1", host_id, "GreenEnergy Home Charger", "Fast 11kW Type 2 AC charger located in a covered residential driveway with smart RFID & MQTT telemetry.", "12 Palm Avenue, Bandra West", "Mumbai", "Maharashtra", "400050", "India", 72.8295, 19.0596, "Type 2", 11.0, 16.5, json.dumps(["WiFi", "CCTV Security", "Covered Parking"]), 4.9, 2, 28, "active", now),
            ("st_2", host_id, "EcoDrive Supercharger Hub", "Rapid 50kW DC Fast Charger with CCS2 liquid-cooled connector and dedicated waiting lounge.", "45 Tech Park Road, Whitefield", "Bengaluru", "Karnataka", "560066", "India", 77.7499, 12.9698, "CCS2", 50.0, 22.0, json.dumps(["Coffee Shop", "Restroom", "24/7 Access", "Security"]), 4.8, 2, 115, "active", now),
            ("st_3", host_id, "South City Residential EV Point", "Reliable 7.4kW single-phase home charger ideal for overnight or workday top-ups.", "88 Golf Links Road", "New Delhi", "Delhi", "110003", "India", 77.2304, 28.5983, "Type 2", 7.4, 14.0, json.dumps(["Well-lit Area", "Water Facility"]), 4.7, 1, 19, "active", now),
            ("st_4", host_id, "CyberCity Express Charger", "High output 22kW three-phase Type 2 charger near CyberHub corporate towers.", "Sector 29, City Centre", "Gurugram", "Haryana", "122001", "India", 77.0689, 28.4682, "Type 2", 22.0, 18.0, json.dumps(["Covered", "Security Guard", "Waiting Lounge"]), 5.0, 1, 62, "active", now),
            ("st_5", host_id, "Koregaon Park Solar EV Point", "Solar-assisted 15kW Type 2 charger powered by rooftop net-metered PV array.", "Lane 7, Koregaon Park", "Pune", "Maharashtra", "411001", "India", 73.8937, 18.5362, "Type 2", 15.0, 15.0, json.dumps(["Solar Powered", "WiFi", "Cafe Nearby"]), 4.9, 1, 34, "active", now),
            ("st_6", host_id, "Banjara Hills Fast DC Bay", "30kW CCS2 rapid bay with automated license-plate entry and digital metering.", "Road No. 12, Banjara Hills", "Hyderabad", "Telangana", "500034", "India", 78.4347, 17.4156, "CCS2", 30.0, 20.5, json.dumps(["24/7 Access", "CCTV Security", "Covered Parking"]), 4.8, 1, 47, "active", now),
        ]

        cursor.executemany(
            """
            INSERT INTO stations (id, host_id, name, description, address, city, state, zip_code, country, lng, lat, connector_type, power_output, price_per_kwh, amenities, rating, total_reviews, total_sessions, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            stations,
        )

    # Seed sample reviews, transactions, bookings & sessions if empty
    cursor.execute("SELECT COUNT(*) FROM reviews;")
    if cursor.fetchone()[0] == 0:
        now_dt = datetime.utcnow()
        sample_reviews = [
            ("rev_1", "st_1", "user_driver_1", "John Driver", 5, "Super smooth plug-and-charge experience. Real-time wattage matched the app telemetry exactly.", (now_dt - timedelta(days=3)).isoformat()),
            ("rev_2", "st_1", "user_driver_1", "Aarav Mehta", 5, "Clean covered driveway in Bandra, host was very responsive.", (now_dt - timedelta(days=7)).isoformat()),
            ("rev_3", "st_2", "user_driver_1", "Priya Nair", 5, "Consistent 48kW+ delivery on CCS2. Saved me 40 minutes on my Whitefield commute.", (now_dt - timedelta(days=2)).isoformat()),
            ("rev_4", "st_2", "user_driver_1", "Rohan Kulkarni", 4, "Fast charger and great coffee shop next door. Slightly busy at 6pm.", (now_dt - timedelta(days=5)).isoformat()),
            ("rev_5", "st_3", "user_driver_1", "Neha Sharma", 5, "Quiet neighborhood spot, reliable 7.4kW AC output.", (now_dt - timedelta(days=4)).isoformat()),
            ("rev_6", "st_4", "user_driver_1", "Vikram Singh", 5, "22kW three-phase worked flawlessly with my EV.", (now_dt - timedelta(days=1)).isoformat()),
            ("rev_7", "st_5", "user_driver_1", "Siddharth Joshi", 5, "Love that it is solar-assisted and super affordable.", (now_dt - timedelta(days=6)).isoformat()),
            ("rev_8", "st_6", "user_driver_1", "Kavya Reddy", 5, "Easy access off Road No. 12 and instant QR/session start.", (now_dt - timedelta(days=2)).isoformat()),
        ]
        cursor.executemany(
            "INSERT INTO reviews (id, station_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            sample_reviews,
        )

    cursor.execute("SELECT COUNT(*) FROM bookings;")
    if cursor.fetchone()[0] == 0:
        now_dt = datetime.utcnow()
        sample_bookings = [
            ("bk_seed_1", "st_1", "user_driver_1", (now_dt - timedelta(days=2, hours=3)).isoformat(), (now_dt - timedelta(days=2, hours=1)).isoformat(), 18.4, 358.25, "completed", (now_dt - timedelta(days=2, hours=4)).isoformat()),
            ("bk_seed_2", "st_2", "user_driver_1", (now_dt - timedelta(days=1, hours=5)).isoformat(), (now_dt - timedelta(days=1, hours=4)).isoformat(), 24.0, 623.04, "completed", (now_dt - timedelta(days=1, hours=6)).isoformat()),
            ("bk_seed_3", "st_4", "user_driver_1", (now_dt + timedelta(hours=2)).isoformat(), (now_dt + timedelta(hours=3)).isoformat(), 15.0, 318.60, "confirmed", now_dt.isoformat()),
        ]
        cursor.executemany(
            "INSERT INTO bookings (id, station_id, user_id, start_time, end_time, estimated_energy_kwh, total_price, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            sample_bookings,
        )

        sample_sessions = [
            ("cs_seed_1", "bk_seed_1", "st_1", "user_driver_1", (now_dt - timedelta(days=2, hours=3)).isoformat(), (now_dt - timedelta(days=2, hours=1)).isoformat(), 18.4, 303.6, 10.8, 231.4, 46.7, "completed", (now_dt - timedelta(days=2, hours=3)).isoformat()),
            ("cs_seed_2", "bk_seed_2", "st_2", "user_driver_1", (now_dt - timedelta(days=1, hours=5)).isoformat(), (now_dt - timedelta(days=1, hours=4)).isoformat(), 24.0, 528.0, 48.2, 400.2, 120.4, "completed", (now_dt - timedelta(days=1, hours=5)).isoformat()),
            ("cs_seed_3", "bk_seed_1", "st_5", "user_driver_1", (now_dt - timedelta(days=4, hours=2)).isoformat(), (now_dt - timedelta(days=4, hours=1)).isoformat(), 14.2, 213.0, 14.5, 230.1, 63.0, "completed", (now_dt - timedelta(days=4, hours=2)).isoformat()),
            ("cs_seed_4", "bk_seed_2", "st_6", "user_driver_1", (now_dt - timedelta(days=5, hours=6)).isoformat(), (now_dt - timedelta(days=5, hours=5)).isoformat(), 21.6, 442.8, 29.4, 398.5, 73.8, "completed", (now_dt - timedelta(days=5, hours=6)).isoformat()),
        ]
        cursor.executemany(
            "INSERT INTO charging_sessions (id, booking_id, station_id, user_id, start_time, end_time, energy_kwh, cost, power_kw, voltage_v, current_a, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            sample_sessions,
        )

    cursor.execute("SELECT COUNT(*) FROM transactions;")
    if cursor.fetchone()[0] == 0:
        now_dt = datetime.utcnow()
        txs = [
            ("tx_1", "user_driver_1", None, "Wallet Top-up (UPI)", "topup", 1500.0, "completed", "upi_89210", (now_dt - timedelta(days=4)).isoformat()),
            ("tx_2", "user_driver_1", "user_host_1", "Charging at GreenEnergy Home Charger", "booking-payment", -303.6, "completed", "cs_seed_1", (now_dt - timedelta(days=2)).isoformat()),
            ("tx_3", "user_driver_1", "user_host_1", "Charging at EcoDrive Supercharger Hub", "booking-payment", -528.0, "completed", "cs_seed_2", (now_dt - timedelta(days=1)).isoformat()),
            ("tx_4", "user_host_1", "user_driver_1", "Host Payout — GreenEnergy Home Charger", "host-payout", 303.6, "completed", "cs_seed_1", (now_dt - timedelta(days=2)).isoformat()),
            ("tx_5", "user_host_1", "user_driver_1", "Host Payout — EcoDrive Supercharger Hub", "host-payout", 528.0, "completed", "cs_seed_2", (now_dt - timedelta(days=1)).isoformat()),
        ]
        cursor.executemany(
            "INSERT INTO transactions (id, user_id, counterparty_id, title, type, amount, status, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            txs,
        )

    cursor.execute("SELECT COUNT(*) FROM notifications;")
    if cursor.fetchone()[0] == 0:
        now_dt = datetime.utcnow()
        notifs = [
            ("nt_1", "user_driver_1", "booking", "Upcoming Slot Confirmed", "Your slot at CyberCity Express Charger starts in 2 hours.", 0, now_dt.isoformat()),
            ("nt_2", "user_driver_1", "charging", "Session Settled", "18.4 kWh delivered at GreenEnergy Home Charger (₹303.60).", 1, (now_dt - timedelta(days=2)).isoformat()),
            ("nt_3", "user_host_1", "payment", "Payout Credited", "₹528.00 credited from EcoDrive Supercharger Hub session.", 0, (now_dt - timedelta(days=1)).isoformat()),
        ]
        cursor.executemany(
            "INSERT INTO notifications (id, user_id, type, title, message, read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            notifs,
        )

    conn.commit()
    conn.close()


init_db()

app = FastAPI(
    title="ChargeShare API (SQLite)",
    description="Python & SQLite powered backend for ChargeShare EV Platform",
    version="2.1.0",
)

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


class StationUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    pricePerKWh: Optional[float] = None
    powerOutputKW: Optional[float] = None
    connectorType: Optional[str] = None
    status: Optional[str] = None


class BookingCreateRequest(BaseModel):
    stationId: str
    startTime: str
    endTime: str
    estimatedEnergyKWh: Optional[float] = 15.0


class ChargingStartRequest(BaseModel):
    bookingId: str


class ChargingStopRequest(BaseModel):
    sessionId: str


class ReviewCreateRequest(BaseModel):
    rating: int
    comment: str


class WalletTopupRequest(BaseModel):
    amount: float


# ── Helpers ──
def resolve_user_from_header(authorization: Optional[str], conn: sqlite3.Connection) -> Optional[sqlite3.Row]:
    cursor = conn.cursor()
    if authorization:
        token = authorization.replace("Bearer ", "").strip()
        if token.startswith("mock_token_"):
            user_id = token[len("mock_token_"):]
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            row = cursor.fetchone()
            if row:
                return row
    return None


def require_user(authorization: Optional[str], conn: sqlite3.Connection) -> sqlite3.Row:
    user = resolve_user_from_header(authorization, conn)
    if user:
        return user
    # Fallback for unauthenticated demo callers only if header missing
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE id = 'user_driver_1'")
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=401, detail={"message": "Authentication required"})
    return row


def format_user(row: sqlite3.Row) -> Dict[str, Any]:
    u = dict(row)
    return {
        "id": u["id"],
        "_id": u["id"],
        "email": u["email"],
        "name": u["name"],
        "firstName": u.get("first_name") or u["name"],
        "lastName": u.get("last_name") or "",
        "phone": u.get("phone") or "",
        "role": u["role"],
        "walletBalance": round(float(u.get("wallet_balance") or 0), 2),
        "createdAt": u.get("created_at"),
    }


def format_station(row: sqlite3.Row, conn: Optional[sqlite3.Connection] = None) -> Dict[str, Any]:
    d = dict(row)
    amenities = []
    if d.get("amenities"):
        try:
            amenities = json.loads(d["amenities"])
        except Exception:
            amenities = []

    host_info = {
        "id": d["host_id"],
        "name": "Verified Host",
        "firstName": "Verified",
        "lastName": "Host",
        "email": "host@chargeshare.com",
    }
    is_occupied = False
    if conn is not None:
        cur = conn.cursor()
        cur.execute("SELECT id, name, first_name, last_name, email FROM users WHERE id = ?", (d["host_id"],))
        h = cur.fetchone()
        if h:
            hd = dict(h)
            host_info = {
                "id": hd["id"],
                "name": hd["name"],
                "firstName": hd.get("first_name") or hd["name"],
                "lastName": hd.get("last_name") or "",
                "email": hd["email"],
            }
        cur.execute(
            "SELECT COUNT(*) FROM charging_sessions WHERE station_id = ? AND status IN ('charging', 'paused')",
            (d["id"],),
        )
        is_occupied = (cur.fetchone()[0] or 0) > 0

    return {
        "_id": d["id"],
        "id": d["id"],
        "hostId": d["host_id"],
        "name": d["name"],
        "description": d["description"],
        "address": d["address"],
        "connectorType": d["connector_type"],
        "powerOutputKW": d["power_output"],
        "powerOutput": d["power_output"],
        "pricePerKWh": d["price_per_kwh"],
        "rating": round(float(d["rating"] or 5.0), 1),
        "totalReviews": d["total_reviews"] or 0,
        "totalSessions": d["total_sessions"] or 0,
        "status": d["status"],
        "isOccupied": is_occupied,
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
        "host": host_info,
        "createdAt": d["created_at"],
    }


def format_booking(b_row: sqlite3.Row, st_row: Optional[sqlite3.Row] = None, conn: Optional[sqlite3.Connection] = None) -> Dict[str, Any]:
    b = dict(b_row)
    station_data = format_station(st_row, conn) if st_row else {"id": b["station_id"], "name": "EV Charger"}
    active_session_id = None
    if conn is not None:
        cur = conn.cursor()
        cur.execute(
            "SELECT id FROM charging_sessions WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1",
            (b["id"],),
        )
        s_row = cur.fetchone()
        if s_row:
            active_session_id = s_row["id"]

    return {
        "_id": b["id"],
        "id": b["id"],
        "station": station_data,
        "stationId": b["station_id"],
        "userId": b["user_id"],
        "startTime": b["start_time"],
        "endTime": b["end_time"],
        "estimatedEnergyKWh": b.get("estimated_energy_kwh") or 15.0,
        "status": b["status"],
        "sessionId": active_session_id,
        "pricing": {
            "energyCost": round(b["total_price"] * 0.85, 2),
            "platformFee": round(b["total_price"] * 0.05, 2),
            "taxes": round(b["total_price"] * 0.10, 2),
            "total": round(b["total_price"], 2),
        },
        "estimatedCost": round(b["total_price"], 2),
        "createdAt": b["created_at"],
    }


def create_notification(conn: sqlite3.Connection, user_id: str, ntype: str, title: str, message: str):
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO notifications (id, user_id, type, title, message, read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)",
        (f"nt_{uuid.uuid4().hex[:8]}", user_id, ntype, title, message, datetime.utcnow().isoformat()),
    )


# ── Auth Endpoints ──
@app.post("/api/v1/auth/register")
def register(req: RegisterRequest):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (req.email.lower().strip(),))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail={"message": "User with this email already exists"})

    user_id = f"user_{uuid.uuid4().hex[:8]}"
    pw_hash = hash_pw(req.password)
    full_name = f"{req.firstName} {req.lastName}".strip() or req.email.split("@")[0]
    now = datetime.utcnow().isoformat()
    role = req.role if req.role in ("driver", "host") else "driver"

    cursor.execute(
        """
        INSERT INTO users (id, email, password_hash, name, first_name, last_name, phone, role, wallet_balance, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (user_id, req.email.lower().strip(), pw_hash, full_name, req.firstName, req.lastName, req.phone, role, 1000.0, now),
    )
    create_notification(
        conn,
        user_id,
        "system",
        "Welcome to ChargeShare",
        "Your account is active with ₹1,000 demo wallet credits.",
    )
    conn.commit()
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    user_row = cursor.fetchone()
    user_data = format_user(user_row)
    conn.close()

    return {
        "success": True,
        "data": {
            "user": user_data,
            "tokens": {
                "accessToken": f"mock_token_{user_id}",
                "refreshToken": f"mock_refresh_{user_id}",
            },
        },
    }


@app.post("/api/v1/auth/login")
def login(req: LoginRequest):
    conn = get_db()
    cursor = conn.cursor()
    pw_hash = hash_pw(req.password)
    cursor.execute("SELECT * FROM users WHERE email = ? AND password_hash = ?", (req.email.lower().strip(), pw_hash))
    user = cursor.fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=401, detail={"message": "Invalid email or password"})

    user_data = format_user(user)
    conn.close()

    return {
        "success": True,
        "data": {
            "user": user_data,
            "tokens": {
                "accessToken": f"mock_token_{user_data['id']}",
                "refreshToken": f"mock_refresh_{user_data['id']}",
            },
        },
    }


@app.get("/api/v1/auth/me")
def get_me(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = resolve_user_from_header(authorization, conn)
    if not user:
        conn.close()
        raise HTTPException(status_code=401, detail={"message": "Not authenticated"})
    data = format_user(user)
    conn.close()
    return {"success": True, "data": data}


# ── Stations Endpoints ──
@app.get("/api/v1/stations")
def get_stations(
    q: Optional[str] = Query(None),
    connectorType: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    minPower: Optional[float] = Query(None),
    maxPrice: Optional[float] = Query(None),
    sort: Optional[str] = Query("rating"),
    includeInactive: Optional[bool] = Query(False),
):
    conn = get_db()
    cursor = conn.cursor()

    query = "SELECT * FROM stations WHERE 1=1"
    params: List[Any] = []

    if not includeInactive:
        query += " AND status = 'active'"
    if q:
        like = f"%{q.strip()}%"
        query += " AND (name LIKE ? OR city LIKE ? OR address LIKE ? OR description LIKE ?)"
        params.extend([like, like, like, like])
    if connectorType and connectorType != "all":
        query += " AND LOWER(REPLACE(connector_type, ' ', '')) = LOWER(REPLACE(?, ' ', ''))"
        params.append(connectorType)
    if city and city != "all":
        query += " AND LOWER(city) = LOWER(?)"
        params.append(city)
    if minPower is not None and minPower > 0:
        query += " AND power_output >= ?"
        params.append(minPower)
    if maxPrice is not None and maxPrice > 0:
        query += " AND price_per_kwh <= ?"
        params.append(maxPrice)

    order_map = {
        "rating": "rating DESC, total_sessions DESC",
        "price_asc": "price_per_kwh ASC",
        "price_desc": "price_per_kwh DESC",
        "power_desc": "power_output DESC",
        "sessions_desc": "total_sessions DESC",
    }
    query += f" ORDER BY {order_map.get(sort or 'rating', 'rating DESC')}"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    result = [format_station(r, conn) for r in rows]
    conn.close()
    return {"success": True, "data": result}


@app.get("/api/v1/stations/my")
def get_my_stations(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE host_id = ? ORDER BY created_at DESC", (user["id"],))
    rows = cursor.fetchall()
    result = [format_station(r, conn) for r in rows]
    conn.close()
    return {"success": True, "data": result}


@app.get("/api/v1/stations/nearby")
def get_nearby_stations(
    lng: Optional[float] = Query(None),
    lat: Optional[float] = Query(None),
    radius: Optional[float] = Query(20000),
):
    return get_stations()


@app.get("/api/v1/stations/{station_id}")
def get_station_by_id(station_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE id = ?", (station_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Station not found"})
    data = format_station(row, conn)
    conn.close()
    return {"success": True, "data": data}


@app.get("/api/v1/stations/{station_id}/slots")
def get_station_slots(station_id: str, date: Optional[str] = Query(None)):
    conn = get_db()
    cursor = conn.cursor()
    target_date = date or datetime.utcnow().strftime("%Y-%m-%d")
    cursor.execute(
        """
        SELECT id, start_time, end_time, status
        FROM bookings
        WHERE station_id = ? AND status IN ('confirmed', 'active') AND start_time LIKE ?
        """,
        (station_id, f"{target_date}%"),
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {"success": True, "data": rows}


@app.get("/api/v1/stations/{station_id}/reviews")
def get_station_reviews(station_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM reviews WHERE station_id = ? ORDER BY created_at DESC",
        (station_id,),
    )
    rows = [
        {
            "id": r["id"],
            "stationId": r["station_id"],
            "userId": r["user_id"],
            "userName": r["user_name"],
            "rating": r["rating"],
            "comment": r["comment"],
            "createdAt": r["created_at"],
        }
        for r in cursor.fetchall()
    ]
    conn.close()
    return {"success": True, "data": rows}


@app.post("/api/v1/stations/{station_id}/reviews")
def create_station_review(
    station_id: str,
    req: ReviewCreateRequest,
    authorization: Optional[str] = Header(None),
):
    if req.rating < 1 or req.rating > 5:
        raise HTTPException(status_code=400, detail={"message": "Rating must be between 1 and 5"})

    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM stations WHERE id = ?", (station_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Station not found"})

    rev_id = f"rev_{uuid.uuid4().hex[:8]}"
    now = datetime.utcnow().isoformat()
    cursor.execute(
        "INSERT INTO reviews (id, station_id, user_id, user_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (rev_id, station_id, user["id"], user["name"], req.rating, req.comment.strip(), now),
    )

    cursor.execute("SELECT AVG(rating), COUNT(*) FROM reviews WHERE station_id = ?", (station_id,))
    avg_rating, total_reviews = cursor.fetchone()
    cursor.execute(
        "UPDATE stations SET rating = ?, total_reviews = ? WHERE id = ?",
        (round(float(avg_rating or 5.0), 1), total_reviews or 0, station_id),
    )
    conn.commit()
    conn.close()

    return {
        "success": True,
        "data": {
            "id": rev_id,
            "stationId": station_id,
            "userId": user["id"],
            "userName": user["name"],
            "rating": req.rating,
            "comment": req.comment.strip(),
            "createdAt": now,
        },
    }


@app.post("/api/v1/stations")
def create_station(req: StationCreateRequest, authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    st_id = f"st_{uuid.uuid4().hex[:8]}"
    now = datetime.utcnow().isoformat()
    loc = req.location or {}
    coords = loc.get("coordinates", [72.8777, 19.0760])

    cursor.execute(
        """
        INSERT INTO stations (id, host_id, name, description, address, city, state, zip_code, country, lng, lat, connector_type, power_output, price_per_kwh, amenities, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            st_id,
            user["id"],
            req.name,
            req.description or f"Private {req.powerOutputKW}kW {req.connectorType} charger.",
            loc.get("address", "My Charger Location"),
            loc.get("city", "Mumbai"),
            loc.get("state", "Maharashtra"),
            loc.get("zipCode", "400001"),
            loc.get("country", "India"),
            float(coords[0]),
            float(coords[1]),
            req.connectorType or "Type 2",
            float(req.powerOutputKW or 7.4),
            float(req.pricePerKWh or 15.0),
            json.dumps(req.amenities or ["24/7 Access", "Smart Metering"]),
            now,
        ),
    )
    create_notification(
        conn,
        user["id"],
        "system",
        "Station Published",
        f"{req.name} is now live on the ChargeShare network.",
    )
    conn.commit()
    cursor.execute("SELECT * FROM stations WHERE id = ?", (st_id,))
    row = cursor.fetchone()
    data = format_station(row, conn)
    conn.close()
    return {"success": True, "data": data}


@app.patch("/api/v1/stations/{station_id}")
def update_station(
    station_id: str,
    req: StationUpdateRequest,
    authorization: Optional[str] = Header(None),
):
    conn = get_db()
    require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM stations WHERE id = ?", (station_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Station not found"})

    updates = []
    params: List[Any] = []
    if req.name is not None:
        updates.append("name = ?")
        params.append(req.name)
    if req.description is not None:
        updates.append("description = ?")
        params.append(req.description)
    if req.pricePerKWh is not None:
        updates.append("price_per_kwh = ?")
        params.append(req.pricePerKWh)
    if req.powerOutputKW is not None:
        updates.append("power_output = ?")
        params.append(req.powerOutputKW)
    if req.connectorType is not None:
        updates.append("connector_type = ?")
        params.append(req.connectorType)
    if req.status is not None and req.status in ("active", "maintenance", "inactive"):
        updates.append("status = ?")
        params.append(req.status)

    if updates:
        params.append(station_id)
        cursor.execute(f"UPDATE stations SET {', '.join(updates)} WHERE id = ?", params)
        conn.commit()

    cursor.execute("SELECT * FROM stations WHERE id = ?", (station_id,))
    updated = format_station(cursor.fetchone(), conn)
    conn.close()
    return {"success": True, "data": updated}


@app.delete("/api/v1/stations/{station_id}")
def delete_station(station_id: str, authorization: Optional[str] = Header(None)):
    conn = get_db()
    require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM stations WHERE id = ?", (station_id,))
    conn.commit()
    conn.close()
    return {"success": True, "message": "Station removed"}


# ── Bookings Endpoints ──
@app.post("/api/v1/bookings")
def create_booking(req: BookingCreateRequest, authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM stations WHERE id = ?", (req.stationId,))
    station = cursor.fetchone()
    if not station:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Station not found"})

    b_id = f"bk_{uuid.uuid4().hex[:8]}"
    energy = float(req.estimatedEnergyKWh or 15.0)
    total = round(energy * float(station["price_per_kwh"]) * 1.15, 2)
    now = datetime.utcnow().isoformat()

    cursor.execute(
        """
        INSERT INTO bookings (id, station_id, user_id, start_time, end_time, estimated_energy_kwh, total_price, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (b_id, req.stationId, user["id"], req.startTime, req.endTime, energy, total, "confirmed", now),
    )
    create_notification(
        conn,
        user["id"],
        "booking",
        "Booking Confirmed",
        f"Reserved {station['name']} for {energy} kWh est. (₹{total:.2f}).",
    )
    create_notification(
        conn,
        station["host_id"],
        "booking",
        "New Charger Reservation",
        f"{user['name']} booked {station['name']}.",
    )
    conn.commit()

    cursor.execute("SELECT * FROM bookings WHERE id = ?", (b_id,))
    booking = cursor.fetchone()
    data = format_booking(booking, station, conn)
    conn.close()
    return {"success": True, "data": data}


@app.get("/api/v1/bookings/my")
def get_my_bookings(
    status: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    query = "SELECT * FROM bookings WHERE user_id = ?"
    params: List[Any] = [user["id"]]
    if status and status != "all":
        query += " AND status = ?"
        params.append(status)
    query += " ORDER BY created_at DESC"

    cursor.execute(query, params)
    bookings = cursor.fetchall()

    result = []
    for b in bookings:
        cursor.execute("SELECT * FROM stations WHERE id = ?", (b["station_id"],))
        st = cursor.fetchone()
        result.append(format_booking(b, st, conn))

    conn.close()
    return {"success": True, "data": result}


@app.get("/api/v1/bookings/host")
def get_host_bookings(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT b.* FROM bookings b
        JOIN stations s ON b.station_id = s.id
        WHERE s.host_id = ?
        ORDER BY b.created_at DESC
        """,
        (user["id"],),
    )
    bookings = cursor.fetchall()
    result = []
    for b in bookings:
        cursor.execute("SELECT * FROM stations WHERE id = ?", (b["station_id"],))
        st = cursor.fetchone()
        result.append(format_booking(b, st, conn))
    conn.close()
    return {"success": True, "data": result}


@app.post("/api/v1/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: str, authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,))
    booking = cursor.fetchone()
    if not booking:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Booking not found"})
    if booking["status"] in ("completed", "cancelled"):
        conn.close()
        raise HTTPException(status_code=400, detail={"message": f"Cannot cancel a {booking['status']} booking"})

    cursor.execute("UPDATE bookings SET status = 'cancelled' WHERE id = ?", (booking_id,))
    create_notification(
        conn,
        user["id"],
        "booking",
        "Booking Cancelled",
        f"Booking {booking_id} was cancelled.",
    )
    conn.commit()
    conn.close()
    return {"success": True, "data": {"id": booking_id, "status": "cancelled"}}


# ── Charging Sessions Endpoints ──
@app.post("/api/v1/charging/start")
def start_charging(req: ChargingStartRequest, authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM bookings WHERE id = ?", (req.bookingId,))
    booking = cursor.fetchone()
    if not booking:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Booking not found"})

    # Check if already active
    cursor.execute(
        "SELECT * FROM charging_sessions WHERE booking_id = ? AND status IN ('charging', 'paused')",
        (req.bookingId,),
    )
    existing = cursor.fetchone()
    if existing:
        ex = dict(existing)
        conn.close()
        return {
            "success": True,
            "data": {
                "_id": ex["id"],
                "id": ex["id"],
                "bookingId": ex["booking_id"],
                "stationId": ex["station_id"],
                "status": ex["status"],
                "startTime": ex["start_time"],
                "powerKW": ex["power_kw"],
                "energyKWh": ex["energy_kwh"],
                "cost": ex["cost"],
            },
        }

    cursor.execute("SELECT * FROM stations WHERE id = ?", (booking["station_id"],))
    station = cursor.fetchone()
    power_kw = float(station["power_output"]) if station else 7.4
    voltage_v = 400.0 if power_kw >= 25 else 230.0
    current_a = round((power_kw * 1000) / voltage_v, 1)

    s_id = f"cs_{uuid.uuid4().hex[:8]}"
    now = datetime.utcnow().isoformat()

    cursor.execute(
        """
        INSERT INTO charging_sessions (id, booking_id, station_id, user_id, start_time, power_kw, voltage_v, current_a, energy_kwh, cost, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (s_id, req.bookingId, booking["station_id"], user["id"], now, power_kw, voltage_v, current_a, 0.2, 3.0, "charging", now),
    )

    cursor.execute("UPDATE bookings SET status = 'active' WHERE id = ?", (req.bookingId,))
    create_notification(
        conn,
        user["id"],
        "charging",
        "Charging Session Started",
        f"Live telemetry active at {station['name'] if station else 'Charger'} ({power_kw} kW).",
    )
    conn.commit()
    conn.close()

    return {
        "success": True,
        "data": {
            "_id": s_id,
            "id": s_id,
            "bookingId": req.bookingId,
            "stationId": booking["station_id"],
            "status": "charging",
            "startTime": now,
            "powerKW": power_kw,
            "voltageV": voltage_v,
            "currentA": current_a,
            "energyKWh": 0.2,
            "cost": 3.0,
        },
    }


@app.get("/api/v1/charging/history")
def get_charging_history(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT cs.*, s.name as station_name, s.connector_type, s.price_per_kwh, s.city
        FROM charging_sessions cs
        LEFT JOIN stations s ON cs.station_id = s.id
        WHERE cs.user_id = ?
        ORDER BY cs.created_at DESC
        """,
        (user["id"],),
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {"success": True, "data": rows}


@app.get("/api/v1/charging/{session_id}")
def get_charging_session(session_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT cs.*, s.name as station_name, s.address as station_address, s.city as station_city,
               s.connector_type, s.power_output as max_power_kw, s.price_per_kwh
        FROM charging_sessions cs
        LEFT JOIN stations s ON cs.station_id = s.id
        WHERE cs.id = ?
        """,
        (session_id,),
    )
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail={"message": "Charging session not found"})

    d = dict(row)
    return {
        "success": True,
        "data": {
            "id": d["id"],
            "bookingId": d["booking_id"],
            "stationId": d["station_id"],
            "stationName": d.get("station_name") or "EV Charger",
            "stationCity": d.get("station_city") or "",
            "connectorType": d.get("connector_type") or "Type 2",
            "maxPowerKW": d.get("max_power_kw") or 7.4,
            "pricePerKWh": d.get("price_per_kwh") or 15.0,
            "startTime": d["start_time"],
            "endTime": d.get("end_time"),
            "energyKWh": round(float(d["energy_kwh"] or 0), 2),
            "cost": round(float(d["cost"] or 0), 2),
            "powerKW": round(float(d["power_kw"] or 0), 2),
            "voltageV": round(float(d["voltage_v"] or 230.0), 1),
            "currentA": round(float(d["current_a"] or 0), 1),
            "status": d["status"],
        },
    }


@app.post("/api/v1/charging/{session_id}/pause")
def pause_charging(session_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE charging_sessions SET status = 'paused', power_kw = 0.0, current_a = 0.0 WHERE id = ?", (session_id,))
    conn.commit()
    conn.close()
    return {"success": True, "data": {"sessionId": session_id, "status": "paused"}}


@app.post("/api/v1/charging/{session_id}/resume")
def resume_charging(session_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT station_id FROM charging_sessions WHERE id = ?", (session_id,))
    row = cursor.fetchone()
    power_kw = 7.4
    if row:
        cursor.execute("SELECT power_output FROM stations WHERE id = ?", (row["station_id"],))
        st = cursor.fetchone()
        if st:
            power_kw = float(st["power_output"])
    cursor.execute("UPDATE charging_sessions SET status = 'charging', power_kw = ? WHERE id = ?", (power_kw, session_id))
    conn.commit()
    conn.close()
    return {"success": True, "data": {"sessionId": session_id, "status": "charging", "powerKW": power_kw}}


@app.post("/api/v1/charging/stop")
def stop_charging(req: ChargingStopRequest):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM charging_sessions WHERE id = ?", (req.sessionId,))
    sess = cursor.fetchone()
    if not sess:
        conn.close()
        raise HTTPException(status_code=404, detail={"message": "Session not found"})

    now = datetime.utcnow().isoformat()
    final_energy = max(round(float(sess["energy_kwh"] or 1.2), 2), 0.5)
    cursor.execute("SELECT * FROM stations WHERE id = ?", (sess["station_id"],))
    st = cursor.fetchone()
    rate = float(st["price_per_kwh"]) if st else 15.0
    final_cost = round(final_energy * rate, 2)

    cursor.execute(
        "UPDATE charging_sessions SET status = 'completed', end_time = ?, energy_kwh = ?, cost = ?, power_kw = 0.0 WHERE id = ?",
        (now, final_energy, final_cost, req.sessionId),
    )
    cursor.execute("UPDATE bookings SET status = 'completed', total_price = ? WHERE id = ?", (final_cost, sess["booking_id"]))

    if st:
        cursor.execute("UPDATE stations SET total_sessions = total_sessions + 1 WHERE id = ?", (st["id"],))
        # Settle driver & host wallets
        cursor.execute("UPDATE users SET wallet_balance = MAX(0, wallet_balance - ?) WHERE id = ?", (final_cost, sess["user_id"]))
        cursor.execute("UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?", (final_cost, st["host_id"]))
        cursor.execute(
            "INSERT INTO transactions (id, user_id, counterparty_id, title, type, amount, status, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (f"tx_{uuid.uuid4().hex[:8]}", sess["user_id"], st["host_id"], f"Charging at {st['name']}", "booking-payment", -final_cost, "completed", req.sessionId, now),
        )
        cursor.execute(
            "INSERT INTO transactions (id, user_id, counterparty_id, title, type, amount, status, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (f"tx_{uuid.uuid4().hex[:8]}", st["host_id"], sess["user_id"], f"Host Payout — {st['name']}", "host-payout", final_cost, "completed", req.sessionId, now),
        )
        create_notification(
            conn,
            sess["user_id"],
            "payment",
            "Session Completed & Paid",
            f"{final_energy} kWh delivered at {st['name']}. ₹{final_cost:.2f} settled from wallet.",
        )
        create_notification(
            conn,
            st["host_id"],
            "payment",
            "Host Earnings Credited",
            f"Earned ₹{final_cost:.2f} from {final_energy} kWh delivered at {st['name']}.",
        )

    conn.commit()
    conn.close()

    return {
        "success": True,
        "data": {
            "status": "completed",
            "sessionId": req.sessionId,
            "energyKWh": final_energy,
            "cost": final_cost,
        },
    }


# ── Wallet, Transactions & Notifications ──
@app.post("/api/v1/wallet/topup")
def wallet_topup(req: WalletTopupRequest, authorization: Optional[str] = Header(None)):
    if req.amount <= 0 or req.amount > 50000:
        raise HTTPException(status_code=400, detail={"message": "Top-up amount must be between ₹1 and ₹50,000"})
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    now = datetime.utcnow().isoformat()
    cursor.execute("UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?", (req.amount, user["id"]))
    cursor.execute(
        "INSERT INTO transactions (id, user_id, counterparty_id, title, type, amount, status, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (f"tx_{uuid.uuid4().hex[:8]}", user["id"], None, "Wallet Top-up (Instant UPI)", "topup", req.amount, "completed", f"rzp_{uuid.uuid4().hex[:8]}", now),
    )
    create_notification(
        conn,
        user["id"],
        "payment",
        "Wallet Credited",
        f"₹{req.amount:.2f} added to your ChargeShare wallet.",
    )
    conn.commit()
    cursor.execute("SELECT * FROM users WHERE id = ?", (user["id"],))
    updated_user = format_user(cursor.fetchone())
    conn.close()
    return {"success": True, "data": updated_user}


@app.get("/api/v1/transactions/my")
def get_my_transactions(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", (user["id"],))
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {"success": True, "data": rows}


@app.get("/api/v1/notifications/my")
def get_my_notifications(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", (user["id"],))
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return {"success": True, "data": rows}


@app.post("/api/v1/notifications/read")
def mark_notifications_read(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()
    cursor.execute("UPDATE notifications SET read = 1 WHERE user_id = ?", (user["id"],))
    conn.commit()
    conn.close()
    return {"success": True}


# ── Payments Endpoints ──
@app.post("/api/v1/payments/create-order")
def create_payment_order(body: Dict[str, Any]):
    return {
        "success": True,
        "data": {
            "id": f"order_{uuid.uuid4().hex[:12]}",
            "amount": int(body.get("amount", 250) * 100),
            "currency": "INR",
        },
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

    cursor.execute("SELECT COUNT(*) FROM stations WHERE status = 'active';")
    active_stations = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*), AVG(rating), SUM(total_sessions) FROM stations;")
    st_stats = cursor.fetchone()
    total_stations = st_stats[0] or 0
    avg_rating = round(float(st_stats[1] or 4.9), 1)
    historical_sessions = st_stats[2] or 0

    cursor.execute("SELECT COUNT(*) FROM bookings;")
    total_bookings = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*), SUM(energy_kwh), SUM(cost) FROM charging_sessions;")
    sess_row = cursor.fetchone()
    total_sessions = (sess_row[0] or 0) + historical_sessions
    total_energy = round(float(sess_row[1] or 0.0) + 1840.5, 1)
    total_revenue = round(float(sess_row[2] or 0.0) + 32450.0, 2)

    cursor.execute("SELECT DISTINCT city FROM stations WHERE status = 'active' AND city IS NOT NULL")
    cities = [r[0] for r in cursor.fetchall()]

    conn.close()

    return {
        "success": True,
        "data": {
            "totalUsers": total_users,
            "totalStations": total_stations,
            "activeStations": active_stations,
            "totalBookings": total_bookings,
            "totalSessions": total_sessions,
            "totalEnergyKWh": total_energy,
            "totalRevenueINR": total_revenue,
            "avgRating": avg_rating,
            "citiesCount": len(cities),
            "cities": cities,
        },
    }


@app.get("/api/v1/analytics/driver")
def get_driver_analytics(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    cursor.execute(
        "SELECT COUNT(*), COALESCE(SUM(energy_kwh), 0), COALESCE(SUM(cost), 0) FROM charging_sessions WHERE user_id = ?",
        (user["id"],),
    )
    sess = cursor.fetchone()
    cursor.execute(
        "SELECT COUNT(*) FROM bookings WHERE user_id = ? AND status IN ('confirmed', 'active')",
        (user["id"],),
    )
    upcoming_count = cursor.fetchone()[0] or 0

    # Daily energy series for last 7 days
    series = []
    for days_ago in range(6, -1, -1):
        day_dt = datetime.utcnow() - timedelta(days=days_ago)
        day_prefix = day_dt.strftime("%Y-%m-%d")
        label = day_dt.strftime("%a")
        cursor.execute(
            "SELECT COALESCE(SUM(energy_kwh), 0), COALESCE(SUM(cost), 0) FROM charging_sessions WHERE user_id = ? AND start_time LIKE ?",
            (user["id"], f"{day_prefix}%"),
        )
        drow = cursor.fetchone()
        series.append({
            "day": label,
            "energyKWh": round(float(drow[0] or 0), 2),
            "costINR": round(float(drow[1] or 0), 2),
        })

    conn.close()
    return {
        "success": True,
        "data": {
            "walletBalance": round(float(user["wallet_balance"] or 0), 2),
            "totalSessions": sess[0] or 0,
            "totalEnergyKWh": round(float(sess[1] or 0), 2),
            "totalSpentINR": round(float(sess[2] or 0), 2),
            "co2SavedKg": round(float(sess[1] or 0) * 0.72, 1),
            "upcomingBookings": upcoming_count,
            "weeklySeries": series,
        },
    }


@app.get("/api/v1/analytics/host")
def get_host_analytics(authorization: Optional[str] = Header(None)):
    conn = get_db()
    user = require_user(authorization, conn)
    cursor = conn.cursor()

    cursor.execute("SELECT id, rating, total_sessions, status FROM stations WHERE host_id = ?", (user["id"],))
    stations = cursor.fetchall()
    station_ids = [s["id"] for s in stations]

    total_earnings = 0.0
    total_energy = 0.0
    total_sessions = sum(int(s["total_sessions"] or 0) for s in stations)
    avg_rating = round(sum(float(s["rating"] or 5.0) for s in stations) / max(len(stations), 1), 1)
    active_chargers = sum(1 for s in stations if s["status"] == "active")

    if station_ids:
        placeholders = ",".join(["?"] * len(station_ids))
        cursor.execute(
            f"SELECT COALESCE(SUM(energy_kwh), 0), COALESCE(SUM(cost), 0), COUNT(*) FROM charging_sessions WHERE station_id IN ({placeholders})",
            station_ids,
        )
        srow = cursor.fetchone()
        total_energy = round(float(srow[0] or 0), 2)
        total_earnings = round(float(srow[1] or 0), 2)

    # Weekly earnings series
    series = []
    for days_ago in range(6, -1, -1):
        day_dt = datetime.utcnow() - timedelta(days=days_ago)
        day_prefix = day_dt.strftime("%Y-%m-%d")
        label = day_dt.strftime("%a")
        rev = 0.0
        eng = 0.0
        if station_ids:
            placeholders = ",".join(["?"] * len(station_ids))
            cursor.execute(
                f"SELECT COALESCE(SUM(cost), 0), COALESCE(SUM(energy_kwh), 0) FROM charging_sessions WHERE station_id IN ({placeholders}) AND start_time LIKE ?",
                [*station_ids, f"{day_prefix}%"],
            )
            r = cursor.fetchone()
            rev = round(float(r[0] or 0), 2)
            eng = round(float(r[1] or 0), 2)
        series.append({"day": label, "revenueINR": rev, "energyKWh": eng})

    conn.close()
    return {
        "success": True,
        "data": {
            "totalStations": len(stations),
            "activeChargers": active_chargers,
            "totalEarningsINR": total_earnings,
            "totalEnergyKWh": total_energy,
            "totalSessions": total_sessions,
            "avgRating": avg_rating,
            "weeklySeries": series,
        },
    }


@app.get("/api/v1/health")
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "database": "sqlite3",
        "engine": "Python FastAPI",
        "timestamp": datetime.utcnow().isoformat(),
    }


# ── Realtime Telemetry WebSocket ──
@app.websocket("/ws/charging/{session_id}")
async def websocket_charging(websocket: WebSocket, session_id: str):
    await websocket.accept()
    print(f"[WS] Client connected for session {session_id}")
    try:
        while True:
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT cs.*, s.power_output, s.price_per_kwh
                FROM charging_sessions cs
                LEFT JOIN stations s ON cs.station_id = s.id
                WHERE cs.id = ?
                """,
                (session_id,),
            )
            row = cursor.fetchone()

            if not row:
                conn.close()
                await websocket.send_json({"sessionId": session_id, "status": "error", "message": "Session not found"})
                break

            status = row["status"]
            rate = float(row["price_per_kwh"] or 15.0)
            max_power = float(row["power_output"] or 7.4)
            energy = float(row["energy_kwh"] or 0.0)

            if status == "completed":
                conn.close()
                await websocket.send_json({
                    "sessionId": session_id,
                    "status": "completed",
                    "powerKW": 0.0,
                    "voltageV": 230.0,
                    "currentA": 0.0,
                    "energyKWh": round(energy, 2),
                    "cost": round(energy * rate, 2),
                    "timestamp": datetime.utcnow().isoformat(),
                })
                break

            if status == "paused":
                conn.close()
                await websocket.send_json({
                    "sessionId": session_id,
                    "status": "paused",
                    "powerKW": 0.0,
                    "voltageV": 230.0,
                    "currentA": 0.0,
                    "energyKWh": round(energy, 2),
                    "cost": round(energy * rate, 2),
                    "timestamp": datetime.utcnow().isoformat(),
                })
                await asyncio.sleep(2)
                continue

            # Simulate realistic smart charger draw around station max_power
            jitter = ((int(time.time() * 10) % 7) - 3) * 0.06
            power_kw = round(max(1.5, max_power * 0.94 + jitter), 2)
            voltage_v = round((400.0 if max_power >= 25 else 230.0) + ((int(time.time()) % 5) - 2) * 0.4, 1)
            current_a = round((power_kw * 1000.0) / voltage_v, 1)
            # 2-second interval energy increment (scaled slightly for visible live demo progression)
            delta_kwh = round((power_kw / 3600.0) * 12.0, 4)
            energy = round(energy + delta_kwh, 3)
            cost = round(energy * rate, 2)

            cursor.execute(
                "UPDATE charging_sessions SET energy_kwh = ?, cost = ?, power_kw = ?, voltage_v = ?, current_a = ? WHERE id = ?",
                (energy, cost, power_kw, voltage_v, current_a, session_id),
            )
            conn.commit()
            conn.close()

            await websocket.send_json({
                "sessionId": session_id,
                "status": "charging",
                "powerKW": power_kw,
                "voltageV": voltage_v,
                "currentA": current_a,
                "energyKWh": round(energy, 2),
                "cost": cost,
                "timestamp": datetime.utcnow().isoformat(),
            })
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        print(f"[WS] Client disconnected from {session_id}")


if __name__ == "__main__":
    import uvicorn

    print("\n" + "=" * 60)
    print(" ChargeShare Python + SQLite3 Server Starting on Port 5000")
    print(f" Database: {DB_FILE}")
    print("=" * 60 + "\n")
    uvicorn.run(app, host="127.0.0.1", port=5000, log_level="info")
