# ChargeShare — Multi-Agent Collaboration Guide

> This document describes the agent (service) architecture for the ChargeShare Peer-to-Peer EV Charging Platform. Each agent is an independently deployable service with clear ownership, responsibilities, and well-defined interfaces.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Agents](#agents)
  - [Backend API Agent](#1-backend-api-agent)
  - [Frontend Agent](#2-frontend-agent)
  - [Data Service Agent](#3-data-service-agent)
  - [IoT Firmware Agent](#4-iot-firmware-agent)
- [Communication Patterns](#communication-patterns)
- [Shared Interfaces & Contracts](#shared-interfaces--contracts)
- [Development Workflow](#development-workflow)

---

## Architecture Overview

```
┌──────────────┐     HTTP/WS      ┌──────────────────┐
│   Frontend   │◄────────────────►│   Backend API    │
│ (React SPA)  │                  │ (Node+Express)   │
└──────────────┘                  └────────┬─────────┘
                                           │
                              ┌────────────┼────────────┐
                              │            │            │
                         ┌────▼───┐   ┌────▼───┐  ┌────▼────────┐
                         │MongoDB │   │ Redis  │  │ MQTT Broker  │
                         │        │   │        │  │ (Mosquitto)  │
                         └────┬───┘   └────────┘  └────┬────────┘
                              │                        │
                         ┌────▼────────┐          ┌────▼────────┐
                         │Data Service │          │IoT Firmware │
                         │ (FastAPI)   │          │  (ESP32)    │
                         └─────────────┘          └─────────────┘
```

---

## Agents

### 1. Backend API Agent

| Property       | Value                                                      |
| -------------- | ---------------------------------------------------------- |
| **Directory**  | `backend/`                                                 |
| **Runtime**    | Node.js 20 LTS                                             |
| **Language**   | TypeScript 5.x                                             |
| **Framework**  | Express.js 4.x                                             |
| **Database**   | MongoDB 7 (via Mongoose 8)                                 |
| **Realtime**   | Socket.IO 4.x (WebSocket), MQTT.js (MQTT 5.0 client)      |
| **Payments**   | Razorpay Node SDK                                          |
| **Cache**      | Redis 7 (via ioredis)                                      |
| **Auth**       | JWT (access + refresh tokens), bcrypt                      |
| **Validation** | Zod                                                        |
| **Logging**    | Winston                                                    |
| **Testing**    | Jest + Supertest                                           |

#### Responsibilities

- **Authentication & Authorization** — User registration, login, JWT token lifecycle, role-based access control (`driver`, `host`, `admin`).
- **Station Management** — CRUD operations for EV charging stations, GeoJSON-based geospatial queries (find stations within radius), availability scheduling, photo management.
- **Booking Engine** — Time-slot based booking with conflict detection, automatic cancellation/refund logic, booking lifecycle management (`pending → confirmed → active → completed`).
- **Charging Session Orchestration** — Initiate/pause/stop charging sessions, process real-time telemetry from IoT devices via MQTT, compute energy consumption and cost in real time.
- **Payment Processing** — Razorpay order creation, payment verification via webhook signatures, host payout scheduling, refund processing.
- **Real-time Communication** — Socket.IO server for pushing live charging data, booking updates, and notifications to connected frontend clients.
- **MQTT Bridge** — Subscribe to IoT device topics, translate MQTT telemetry into database writes and Socket.IO events, publish commands back to devices (start/stop/authorize).
- **Notification System** — Generate and deliver in-app notifications for booking confirmations, charging events, payment receipts, and admin alerts.
- **Admin Operations** — Platform-wide statistics, user management, station approval workflow, transaction auditing.
- **Rate Limiting & Security** — Express rate limiting, request validation, CORS policy, helmet security headers.

#### Exposed Interfaces

| Interface           | Protocol       | Endpoint / Topic                                |
| ------------------- | -------------- | ----------------------------------------------- |
| REST API            | HTTP           | `http://backend:5000/api/v1/*`                  |
| WebSocket           | Socket.IO      | `ws://backend:5000` (namespaces: `/charging`, `/notifications`) |
| MQTT Subscriptions  | MQTT 5.0       | `station/+/status`, `station/+/session/#`       |
| MQTT Publications   | MQTT 5.0       | `station/{id}/command/{action}`                 |
| Razorpay Webhooks   | HTTP POST      | `http://backend:5000/api/v1/payments/webhook`   |

---

### 2. Frontend Agent

| Property       | Value                                                  |
| -------------- | ------------------------------------------------------ |
| **Directory**  | `frontend/`                                            |
| **Runtime**    | Node.js 20 LTS (build tooling)                         |
| **Language**   | TypeScript 5.x                                         |
| **Framework**  | React 18 + React Router 6                              |
| **Bundler**    | Vite 5                                                 |
| **Styling**    | Tailwind CSS 3                                         |
| **Maps**       | Leaflet + React-Leaflet (OpenStreetMap tiles)          |
| **State**      | Zustand (client state), TanStack React Query (server)  |
| **HTTP**       | Axios                                                  |
| **Realtime**   | Socket.IO Client                                       |
| **Icons**      | Lucide React                                           |
| **Charts**     | Recharts                                               |

#### Responsibilities

- **Landing & Marketing** — Public-facing landing page showcasing platform features, value proposition, and call-to-action for registration.
- **Authentication UI** — Login, registration, password reset forms with client-side validation and JWT token management (stored in httpOnly cookies or localStorage with refresh logic).
- **Station Discovery** — Interactive map view (Leaflet/Mapbox) with nearby station markers, list view with filtering (connector type, power output, price range, distance), and full station detail pages with photo galleries and reviews.
- **Booking Flow** — Time-slot picker with visual availability calendar, price estimation calculator, booking confirmation and management (view/cancel upcoming bookings).
- **Live Charging Dashboard** — Real-time gauges and charts displaying power draw (kW), energy consumed (kWh), estimated cost (₹), elapsed time. Start/pause/stop controls. Driven by Socket.IO events.
- **Host Dashboard** — Station management (add/edit/remove stations with location picker), earnings analytics (daily/weekly/monthly), payout history, booking calendar.
- **Driver Dashboard** — Active charging sessions, upcoming bookings, charging history with costs, favorite stations.
- **Admin Panel** — Platform-wide KPIs, user management table with search/filter, station approval queue, transaction ledger, system health indicators.
- **Notifications** — Real-time toast notifications via Socket.IO, notification center with read/unread state.
- **Responsive Design** — Mobile-first responsive layouts for all pages using Tailwind breakpoints.

#### Consumed Interfaces

| Dependency       | Protocol   | Usage                                     |
| ---------------- | ---------- | ----------------------------------------- |
| Backend REST API | HTTP       | All CRUD operations, auth, search         |
| Backend Socket   | Socket.IO  | Live charging data, notifications         |
| Map Tiles        | HTTPS      | OpenStreetMap / Mapbox tile server        |

---

### 3. Data Service Agent

| Property       | Value                                              |
| -------------- | -------------------------------------------------- |
| **Directory**  | `data-service/`                                    |
| **Runtime**    | Python 3.11+                                       |
| **Framework**  | FastAPI 0.100+                                     |
| **ORM / ODM**  | Motor (async MongoDB driver)                       |
| **Cache**      | Redis (via aioredis)                               |
| **Libraries**  | Pandas, NumPy, scikit-learn (optional ML)          |
| **Testing**    | Pytest + httpx (async test client)                 |

#### Responsibilities

- **Usage Analytics** — Aggregate and compute charging session statistics: total energy delivered, revenue generated, average session duration, peak usage hours, per-station utilization rates.
- **Revenue Reports** — Generate host earnings reports (daily/weekly/monthly), platform commission calculations, payout summaries.
- **Geospatial Analytics** — Heatmaps of charging activity by region, demand forecasting for station placement recommendations.
- **User Analytics** — User growth trends, retention metrics, top users by energy consumed, user segmentation.
- **Station Performance** — Station uptime monitoring, average rating trends, booking-to-completion ratios, energy throughput.
- **Data Export** — CSV/JSON export endpoints for admin reporting and compliance.
- **Caching Layer** — Redis-backed caching of expensive aggregation queries with TTL-based invalidation.

#### Exposed Interfaces

| Interface     | Protocol | Endpoint                                      |
| ------------- | -------- | --------------------------------------------- |
| Analytics API | HTTP     | `http://data-service:8000/api/v1/analytics/*` |
| Reports API   | HTTP     | `http://data-service:8000/api/v1/reports/*`   |
| Health Check  | HTTP     | `http://data-service:8000/health`             |

#### Consumed Interfaces

| Dependency | Protocol          | Usage                                 |
| ---------- | ----------------- | ------------------------------------- |
| MongoDB    | MongoDB Wire      | Direct read access to all collections |
| Redis      | Redis Protocol    | Query result caching                  |

---

### 4. IoT Firmware Agent

| Property         | Value                                          |
| ---------------- | ---------------------------------------------- |
| **Directory**    | `firmware/` (reference designs, not deployed)   |
| **Hardware**     | ESP32-WROOM-32 / ESP32-S3                      |
| **Framework**    | Arduino / ESP-IDF                              |
| **Connectivity** | WiFi (802.11 b/g/n) + MQTT 5.0                |
| **Sensors**      | ACS712 current sensor, ZMPT101B voltage sensor |
| **Actuators**    | Relay module (contactor control)               |
| **Protocol**     | MQTT over TLS (port 8883) or plain (port 1883) |

#### Responsibilities

- **Device Registration** — On first boot, register with the backend via MQTT birth message containing device ID, firmware version, and capabilities.
- **Charger Control** — Receive start/stop/authorize commands from the backend via MQTT, actuate relay to enable/disable power flow to the EV.
- **Telemetry Reporting** — Sample voltage (V), current (A), and compute power (kW) and cumulative energy (kWh) at configurable intervals (default: every 5 seconds). Publish readings to MQTT.
- **Status Reporting** — Publish periodic heartbeats with device health (WiFi RSSI, uptime, temperature, error codes) and charger state (available, occupied, faulted, offline).
- **Safety Monitoring** — Monitor for over-current, over-voltage, ground fault conditions. Immediately cut relay and publish fault event on anomaly detection.
- **OTA Updates** — Listen for firmware update notifications on a dedicated MQTT topic, download and apply updates via HTTPS.
- **Offline Resilience** — Buffer telemetry in SPIFFS/LittleFS when MQTT connection is lost, replay on reconnect with original timestamps.

#### MQTT Topic Schema

| Topic Pattern                         | Direction | QoS | Payload Description                        |
| ------------------------------------- | --------- | --- | ------------------------------------------ |
| `station/{id}/status`                 | Publish   | 1   | `{ state, uptime, rssi, fw_version }`      |
| `station/{id}/session/data`           | Publish   | 0   | `{ voltage, current, power, energy, ts }`  |
| `station/{id}/session/start`          | Publish   | 1   | `{ session_id, user_id, ts }`              |
| `station/{id}/session/stop`           | Publish   | 1   | `{ session_id, energy_total, ts }`         |
| `station/{id}/session/fault`          | Publish   | 2   | `{ fault_code, description, ts }`          |
| `station/{id}/command/start`          | Subscribe | 1   | `{ session_id, user_id, max_power }`       |
| `station/{id}/command/stop`           | Subscribe | 1   | `{ session_id, reason }`                   |
| `station/{id}/command/authorize`      | Subscribe | 1   | `{ user_id, booking_id }`                  |
| `station/{id}/ota/update`             | Subscribe | 1   | `{ fw_url, fw_version, checksum }`         |

---

## Communication Patterns

### 1. REST (Synchronous Request-Response)

```
Frontend ──HTTP──► Backend API ──HTTP──► Data Service
```

- All CRUD operations, authentication, search queries, and payment flows use standard REST over HTTP/HTTPS.
- The backend API is the **single entry point** for the frontend — the frontend never calls the data service directly.
- The data service is called by the backend (or directly by the admin frontend) for analytics and reports.

### 2. WebSocket (Bidirectional Real-time)

```
Frontend ◄──Socket.IO──► Backend API
```

- **Charging namespace** (`/charging`): Backend pushes real-time session data (power, energy, cost) to the driver's charging dashboard.
- **Notification namespace** (`/notifications`): Backend pushes booking confirmations, payment receipts, station alerts, and admin notifications.
- Authenticated via JWT token passed during the Socket.IO handshake.

### 3. MQTT (IoT Pub/Sub)

```
ESP32 Devices ◄──MQTT──► Mosquitto Broker ◄──MQTT──► Backend API
```

- IoT devices publish telemetry and status to the MQTT broker.
- The backend MQTT client subscribes to device topics, processes incoming data, persists it to MongoDB, and re-broadcasts via Socket.IO.
- The backend publishes commands (start/stop/authorize) back to devices through the broker.
- QoS levels are topic-specific (see IoT Firmware section above).

### 4. Database (Shared State)

```
Backend API ──Mongoose──► MongoDB ◄──Motor── Data Service
```

- MongoDB is the single source of truth shared between the backend API (read/write) and the data service (read-only for analytics).
- Write responsibility belongs exclusively to the backend API to prevent conflicts.

### 5. Cache (Shared Ephemeral State)

```
Backend API ──ioredis──► Redis ◄──aioredis── Data Service
```

- Redis is used for session caching, rate limiting (backend), and analytics query caching (data service).
- Key namespaces are prefixed per service to avoid collisions: `backend:*`, `data:*`.

---

## Shared Interfaces & Contracts

### API Versioning

All services use `/api/v1/` prefix. Breaking changes increment the version.

### Authentication Token Format

```typescript
// JWT Payload (issued by Backend API, consumed by all services)
interface JWTPayload {
  userId: string;       // MongoDB ObjectId
  email: string;
  role: 'driver' | 'host' | 'admin';
  iat: number;          // Issued at (Unix timestamp)
  exp: number;          // Expiry (Unix timestamp)
}
```

### Standard API Response Envelope

```typescript
// Success
interface ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Error
interface ApiError {
  success: false;
  error: {
    code: string;        // e.g., "STATION_NOT_FOUND"
    message: string;
    details?: unknown;
  };
}
```

### Common Data Types

```typescript
// GeoJSON Point (used in Station model)
interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

// Connector types (shared between frontend, backend, firmware)
type ConnectorType = 'Type1' | 'Type2' | 'CCS1' | 'CCS2' | 'CHAdeMO' | 'Tesla' | 'GB/T';

// Charging session states (shared between backend and firmware)
type SessionState = 'initializing' | 'charging' | 'paused' | 'completed' | 'error';

// Booking statuses
type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';
```

### Environment Variable Conventions

| Variable Pattern     | Owner          | Example                         |
| -------------------- | -------------- | ------------------------------- |
| `MONGODB_URI`        | All services   | `mongodb://mongodb:27017/chargeshare` |
| `REDIS_URL`          | All services   | `redis://redis:6379`            |
| `MQTT_BROKER_URL`    | Backend, IoT   | `mqtt://mosquitto:1883`         |
| `JWT_SECRET`         | Backend        | `super-secret-key-change-me`    |
| `RAZORPAY_KEY_*`     | Backend        | `rzp_test_...`                  |
| `PORT`               | Each service   | `5000`, `3000`, `8000`          |

---

## Development Workflow

### Git Branching Strategy

- `main` — Production-ready, protected branch
- `develop` — Integration branch for feature merges
- `feature/<agent>/<description>` — e.g., `feature/backend/booking-engine`
- `fix/<agent>/<description>` — Bug fixes
- `release/vX.Y.Z` — Release candidates

### Agent Ownership Rules

1. **Each agent owns its directory exclusively.** No cross-agent file edits without PR review.
2. **Interface changes require cross-agent coordination.** Any change to API contracts, MQTT topics, or shared types must be documented here first.
3. **Database schema changes are owned by the Backend Agent.** Other agents consume the schema as read-only.
4. **Environment variables shared across agents** must be documented in this file and in each agent's `.env.example`.

### Local Development

```bash
# Start all services
docker-compose up -d

# Start individual service for development
cd backend && npm run dev
cd frontend && npm run dev
cd data-service && uvicorn main:app --reload
```

### Testing

| Agent        | Command                     | Framework       |
| ------------ | --------------------------- | --------------- |
| Backend      | `cd backend && npm test`    | Jest + Supertest|
| Frontend     | `cd frontend && npm test`   | Vitest + RTL    |
| Data Service | `cd data-service && pytest` | Pytest + httpx  |
