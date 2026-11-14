<div align="center">

# ⚡ ChargeShare — Peer-to-Peer EV Charging Platform

**Share your charger. Power the future.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20_LTS-339933?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb)](https://www.mongodb.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://docs.docker.com/compose/)

</div>

---

ChargeShare is an open-source peer-to-peer EV charging platform that enables EV owners to share their private chargers with other drivers. Hosts list their home or workplace chargers, set pricing and availability, and earn money — while drivers discover nearby stations, book time slots, charge their vehicles with real-time IoT monitoring, and pay seamlessly via Razorpay.

---

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Quick Start (Docker)](#quick-start-docker)
  - [Manual Setup](#manual-setup)
- [API Endpoints](#-api-endpoints)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### For Drivers
- 🗺️ **Station Discovery** — Interactive map with nearby chargers, filters by connector type, power output, price, and availability
- 📅 **Smart Booking** — Time-slot based booking with real-time availability, conflict detection, and instant confirmation
- ⚡ **Live Charging Dashboard** — Real-time power (kW), energy (kWh), cost (₹), and elapsed time via IoT telemetry
- 💳 **Seamless Payments** — Pay per kWh via Razorpay (UPI, cards, wallets), with automatic cost calculation
- ⭐ **Reviews & Ratings** — Rate stations and read community reviews to find the best chargers
- 🔔 **Real-time Notifications** — Instant updates for booking confirmations, charging events, and payment receipts

### For Hosts
- 🏠 **List Your Charger** — Add your home/workplace charger with photos, connector details, and pricing
- 📊 **Earnings Dashboard** — Track daily/weekly/monthly earnings, payout history, and station analytics
- 📆 **Availability Management** — Set recurring availability schedules and block dates
- 💰 **Automatic Payouts** — Receive earnings directly to your bank via Razorpay payouts

### For Admins
- 📈 **Platform Dashboard** — Real-time KPIs: active users, total sessions, revenue, station count
- 👥 **User Management** — View, search, and manage all platform users and roles
- 🔍 **Station Oversight** — Approve new stations, monitor performance, handle disputes
- 💹 **Transaction Ledger** — Full audit trail of all payments, payouts, and refunds

### Technical Highlights
- 🔌 **IoT Integration** — ESP32 firmware communicates via MQTT for real-time charger control and telemetry
- 🏗️ **Microservice Architecture** — Independent backend API, frontend SPA, data analytics service, and MQTT broker
- 🐳 **Docker-Ready** — One-command deployment with Docker Compose
- 🔒 **Secure** — JWT authentication, role-based access control, rate limiting, input validation with Zod

---

## 🏛️ Architecture

```
                              ┌─────────────────┐
                              │   Drivers /      │
                              │   Hosts /        │
                              │   Admins         │
                              └────────┬────────┘
                                       │ HTTPS
                              ┌────────▼────────┐
                              │    Frontend      │
                              │  (React + Vite)  │
                              │    Port 3000     │
                              └────────┬────────┘
                                       │ HTTP / WebSocket
                              ┌────────▼────────┐
                     ┌────────┤   Backend API    ├────────┐
                     │        │ (Express + TS)   │        │
                     │        │   Port 5000      │        │
                     │        └───┬─────────┬────┘        │
                     │            │         │             │
              ┌──────▼──┐   ┌────▼───┐  ┌──▼──────┐  ┌──▼──────────┐
              │ MongoDB  │   │ Redis  │  │  MQTT   │  │ Data Service│
              │  :27017  │   │ :6379  │  │ Broker  │  │  (FastAPI)  │
              │          │   │        │  │ :1883   │  │  Port 8000  │
              └──────────┘   └────────┘  └────┬────┘  └─────────────┘
                                              │ MQTT
                                         ┌────▼────┐
                                         │  ESP32  │
                                         │ Charger │
                                         │ Devices │
                                         └─────────┘
```

### Service Overview

| Service          | Description                                              | Port  |
| ---------------- | -------------------------------------------------------- | ----- |
| **Backend API**  | Core REST API, WebSocket server, MQTT client             | 5000  |
| **Frontend**     | React SPA with Vite dev server                           | 3000  |
| **Data Service** | FastAPI analytics and reporting engine                   | 8000  |
| **MongoDB**      | Primary database for all application data                | 27017 |
| **Redis**        | Caching, rate limiting, session store                    | 6379  |
| **Mosquitto**    | MQTT broker for IoT device communication                 | 1883  |
| **ESP32**        | IoT firmware on physical charger hardware                | —     |

---

## 🛠️ Tech Stack

### Backend

| Technology     | Purpose                          | Version |
| -------------- | -------------------------------- | ------- |
| Node.js        | Runtime                          | 20 LTS  |
| TypeScript     | Language                         | 5.x     |
| Express.js     | HTTP framework                   | 4.x     |
| Mongoose       | MongoDB ODM                      | 8.x     |
| Socket.IO      | Real-time WebSocket              | 4.x     |
| MQTT.js        | MQTT client for IoT bridge       | 5.x     |
| Razorpay SDK   | Payment processing               | Latest  |
| Zod            | Request validation               | 3.x     |
| Winston        | Structured logging               | 3.x     |
| ioredis        | Redis client                     | 5.x     |
| Jest           | Testing framework                | 29.x   |
| jsonwebtoken   | JWT authentication               | 9.x     |
| bcryptjs       | Password hashing                 | 2.x     |

### Frontend

| Technology       | Purpose                        | Version |
| ---------------- | ------------------------------ | ------- |
| React            | UI library                     | 18.x    |
| TypeScript       | Language                       | 5.x     |
| Vite             | Build tool & dev server        | 5.x     |
| Tailwind CSS     | Utility-first CSS framework    | 3.x     |
| React Router     | Client-side routing            | 6.x     |
| TanStack Query   | Server state management        | 5.x     |
| Zustand          | Client state management        | 4.x     |
| Axios            | HTTP client                    | 1.x     |
| Socket.IO Client | Real-time communication        | 4.x     |
| Leaflet          | Interactive maps               | 1.9     |
| Recharts         | Data visualization             | 2.x     |
| Lucide React     | Icons                          | Latest  |

### Data Service

| Technology   | Purpose                    | Version |
| ------------ | -------------------------- | ------- |
| Python       | Runtime                    | 3.11+   |
| FastAPI      | Async HTTP framework       | 0.100+  |
| Motor        | Async MongoDB driver       | 3.x     |
| aioredis     | Async Redis client         | 2.x     |
| Pandas       | Data analysis              | 2.x     |
| NumPy        | Numerical computation      | 1.x     |
| Uvicorn      | ASGI server                | 0.23+   |
| Pytest       | Testing                    | 7.x     |

### Infrastructure

| Technology        | Purpose                 | Version |
| ----------------- | ----------------------- | ------- |
| Docker            | Containerization        | 24+     |
| Docker Compose    | Multi-container orchestration | 2.x |
| MongoDB           | Document database       | 7.x     |
| Redis             | In-memory cache/store   | 7.x     |
| Eclipse Mosquitto | MQTT broker             | 2.x     |

### IoT Firmware

| Technology   | Purpose                    |
| ------------ | -------------------------- |
| ESP32        | Microcontroller            |
| Arduino/IDF  | Firmware framework         |
| MQTT 5.0     | Device communication       |
| ACS712       | Current sensing            |
| ZMPT101B     | Voltage sensing            |

---

## 🚀 Getting Started

### Prerequisites

- **Docker** v24+ and **Docker Compose** v2+ (recommended)
- **Node.js** v20 LTS and **npm** v10+ (for manual setup)
- **Python** v3.11+ (for data service manual setup)
- **MongoDB** v7 (if running locally without Docker)
- **Redis** v7 (if running locally without Docker)
- A **Razorpay** account with API keys (test mode works for development)
- A **Mapbox** access token (optional, Leaflet uses OpenStreetMap tiles by default)

### Quick Start (Docker)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/chargeshare.git
cd chargeshare

# 2. Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp data-service/.env.example data-service/.env

# 3. Edit the .env files with your configuration
#    At minimum, set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and JWT_SECRET

# 4. Start all services
docker-compose up -d

# 5. Verify services are running
docker-compose ps

# 6. Open the app
#    Frontend:     http://localhost:3000
#    Backend API:  http://localhost:5000/api/v1/health
#    Data Service: http://localhost:8000/health
#    MQTT Broker:  mqtt://localhost:1883
```

### Manual Setup

#### Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your MongoDB URI, Redis URL, JWT secret, Razorpay keys, etc.

# Run in development mode (with hot reload)
npm run dev

# Run tests
npm test

# Build for production
npm run build
npm start
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api/v1

# Run in development mode
npm run dev

# Build for production
npm run build
npm run preview
```

#### Data Service

```bash
cd data-service

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/macOS
venv\Scripts\activate     # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment variables
cp .env.example .env

# Run in development mode
uvicorn app.main:app --reload --port 8000

# Run tests
pytest
```

---

## 📡 API Endpoints

### Authentication

| Method | Endpoint                      | Description            | Auth |
| ------ | ----------------------------- | ---------------------- | ---- |
| POST   | `/api/v1/auth/register`       | Register a new user    | No   |
| POST   | `/api/v1/auth/login`          | Login and get tokens   | No   |
| POST   | `/api/v1/auth/refresh`        | Refresh access token   | Yes  |
| POST   | `/api/v1/auth/forgot-password`| Request password reset | No   |
| POST   | `/api/v1/auth/reset-password` | Reset password         | No   |
| POST   | `/api/v1/auth/logout`         | Invalidate tokens      | Yes  |

### Stations

| Method | Endpoint                         | Description                  | Auth  |
| ------ | -------------------------------- | ---------------------------- | ----- |
| GET    | `/api/v1/stations`               | List stations (paginated)    | No    |
| GET    | `/api/v1/stations/nearby`        | Find nearby stations (geo)   | No    |
| GET    | `/api/v1/stations/:id`           | Get station details          | No    |
| POST   | `/api/v1/stations`               | Create a new station         | Host  |
| PUT    | `/api/v1/stations/:id`           | Update station               | Host  |
| DELETE | `/api/v1/stations/:id`           | Delete station               | Host  |
| GET    | `/api/v1/stations/:id/reviews`   | Get station reviews          | No    |
| POST   | `/api/v1/stations/:id/reviews`   | Add a review                 | Driver|

### Bookings

| Method | Endpoint                        | Description                   | Auth   |
| ------ | ------------------------------- | ----------------------------- | ------ |
| POST   | `/api/v1/bookings`              | Create a booking              | Driver |
| GET    | `/api/v1/bookings`              | List user's bookings          | Yes    |
| GET    | `/api/v1/bookings/:id`          | Get booking details           | Yes    |
| PATCH  | `/api/v1/bookings/:id/cancel`   | Cancel a booking              | Yes    |
| GET    | `/api/v1/bookings/station/:id`  | Get bookings for a station    | Host   |

### Charging Sessions

| Method | Endpoint                            | Description                | Auth   |
| ------ | ----------------------------------- | -------------------------- | ------ |
| POST   | `/api/v1/charging/start`            | Start a charging session   | Driver |
| POST   | `/api/v1/charging/:id/stop`         | Stop a session             | Yes    |
| POST   | `/api/v1/charging/:id/pause`        | Pause a session            | Driver |
| GET    | `/api/v1/charging/:id`              | Get session details        | Yes    |
| GET    | `/api/v1/charging/history`          | Get charging history       | Yes    |

### Payments

| Method | Endpoint                             | Description              | Auth   |
| ------ | ------------------------------------ | ------------------------ | ------ |
| POST   | `/api/v1/payments/create-order`      | Create Razorpay order    | Yes    |
| POST   | `/api/v1/payments/verify`            | Verify payment           | Yes    |
| POST   | `/api/v1/payments/webhook`           | Razorpay webhook         | No*    |
| GET    | `/api/v1/payments/history`           | Payment history          | Yes    |
| POST   | `/api/v1/payments/payout`            | Request host payout      | Host   |

> \* Webhook endpoint is secured via Razorpay webhook signature verification.

### Users

| Method | Endpoint                        | Description              | Auth  |
| ------ | ------------------------------- | ------------------------ | ----- |
| GET    | `/api/v1/users/profile`         | Get current user profile | Yes   |
| PUT    | `/api/v1/users/profile`         | Update profile           | Yes   |
| GET    | `/api/v1/users/dashboard`       | Dashboard stats          | Yes   |

### Admin

| Method | Endpoint                          | Description               | Auth  |
| ------ | --------------------------------- | ------------------------- | ----- |
| GET    | `/api/v1/admin/stats`             | Platform statistics       | Admin |
| GET    | `/api/v1/admin/users`             | List all users            | Admin |
| PATCH  | `/api/v1/admin/users/:id/role`    | Update user role          | Admin |
| GET    | `/api/v1/admin/stations`          | List all stations         | Admin |
| PATCH  | `/api/v1/admin/stations/:id/approve` | Approve a station      | Admin |
| GET    | `/api/v1/admin/transactions`      | List all transactions     | Admin |

### Notifications

| Method | Endpoint                               | Description             | Auth |
| ------ | -------------------------------------- | ----------------------- | ---- |
| GET    | `/api/v1/notifications`                | Get user notifications  | Yes  |
| PATCH  | `/api/v1/notifications/:id/read`       | Mark as read            | Yes  |
| PATCH  | `/api/v1/notifications/read-all`       | Mark all as read        | Yes  |

### Data Service (Analytics)

| Method | Endpoint                                      | Description                   | Auth  |
| ------ | --------------------------------------------- | ----------------------------- | ----- |
| GET    | `/api/v1/analytics/usage`                     | Platform usage stats          | Admin |
| GET    | `/api/v1/analytics/revenue`                   | Revenue analytics             | Admin |
| GET    | `/api/v1/analytics/stations/:id/performance`  | Station performance metrics   | Host  |
| GET    | `/api/v1/reports/earnings`                    | Host earnings report          | Host  |
| GET    | `/api/v1/reports/export`                      | Export data (CSV/JSON)        | Admin |

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

| Variable               | Description                           | Default / Example                          |
| ---------------------- | ------------------------------------- | ------------------------------------------ |
| `NODE_ENV`             | Environment                           | `development`                              |
| `PORT`                 | Server port                           | `5000`                                     |
| `MONGODB_URI`          | MongoDB connection string             | `mongodb://localhost:27017/chargeshare`     |
| `REDIS_URL`            | Redis connection URL                  | `redis://localhost:6379`                    |
| `JWT_SECRET`           | Secret key for JWT signing            | `your-super-secret-jwt-key`                |
| `JWT_EXPIRES_IN`       | Access token expiry                   | `15m`                                      |
| `JWT_REFRESH_EXPIRES`  | Refresh token expiry                  | `7d`                                       |
| `RAZORPAY_KEY_ID`      | Razorpay API Key ID                   | `rzp_test_xxxxxxxxxxxx`                    |
| `RAZORPAY_KEY_SECRET`  | Razorpay API Key Secret               | `your_razorpay_secret`                     |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret  | `your_webhook_secret`                      |
| `MQTT_BROKER_URL`      | MQTT broker connection URL            | `mqtt://localhost:1883`                     |
| `CORS_ORIGIN`          | Allowed CORS origins                  | `http://localhost:3000`                     |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms)                | `900000` (15 min)                          |
| `RATE_LIMIT_MAX`       | Max requests per window               | `100`                                      |
| `LOG_LEVEL`            | Winston log level                     | `info`                                     |

### Frontend (`frontend/.env`)

| Variable                | Description                         | Default / Example                      |
| ----------------------- | ----------------------------------- | -------------------------------------- |
| `VITE_API_URL`          | Backend API base URL                | `http://localhost:5000/api/v1`         |
| `VITE_WS_URL`           | Socket.IO server URL               | `http://localhost:5000`                |
| `VITE_MAPBOX_TOKEN`     | Mapbox access token (optional)      | `pk.xxxxx`                             |

### Data Service (`data-service/.env`)

| Variable            | Description                          | Default / Example                          |
| ------------------- | ------------------------------------ | ------------------------------------------ |
| `MONGODB_URI`       | MongoDB connection string            | `mongodb://localhost:27017/chargeshare`     |
| `REDIS_URL`         | Redis connection URL                 | `redis://localhost:6379`                    |
| `PORT`              | Server port                          | `8000`                                     |
| `LOG_LEVEL`         | Logging level                        | `info`                                     |
| `CACHE_TTL`         | Default cache TTL in seconds         | `300`                                      |

---

## 📁 Project Structure

```
chargeshare/
├── AGENTS.md                  # Multi-agent collaboration guide
├── README.md                  # This file
├── docker-compose.yml         # Docker orchestration
├── .gitignore                 # Git ignore rules
│
├── backend/                   # Node.js + TypeScript API
│   ├── src/
│   │   ├── config/            # Database, Redis, MQTT, env config
│   │   ├── controllers/       # Request handlers
│   │   ├── middleware/        # Auth, validation, error handling
│   │   ├── models/            # Mongoose schemas
│   │   ├── routes/            # Express routes
│   │   ├── services/          # Business logic
│   │   ├── sockets/           # Socket.IO handlers
│   │   ├── mqtt/              # MQTT client & handlers
│   │   ├── validators/        # Zod validation schemas
│   │   ├── utils/             # Utilities (logger, helpers)
│   │   ├── app.ts             # Express app setup
│   │   └── server.ts          # Server entry point
│   ├── tests/                 # Jest test suites
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/                  # React SPA
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── features/          # Feature-based page modules
│   │   ├── pages/             # Top-level pages
│   │   ├── hooks/             # Custom React hooks
│   │   ├── services/          # API client & Socket.IO
│   │   ├── app/               # Store, providers, router
│   │   ├── types/             # TypeScript type definitions
│   │   └── main.tsx           # App entry point
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── .env.example
│
├── data-service/              # Python FastAPI analytics
│   ├── app/
│   │   ├── routers/           # API route handlers
│   │   ├── services/          # Analytics logic
│   │   ├── models/            # Data models
│   │   ├── config.py          # Configuration
│   │   └── main.py            # FastAPI app entry
│   ├── tests/
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
└── firmware/                  # ESP32 IoT firmware (reference)
    ├── src/
    │   └── main.cpp
    ├── platformio.ini
    └── README.md
```

---

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Getting Started

1. **Fork** the repository
2. **Clone** your fork: `git clone https://github.com/your-username/chargeshare.git`
3. **Create a branch**: `git checkout -b feature/your-feature-name`
4. **Make your changes** with clear, descriptive commits
5. **Test** your changes thoroughly
6. **Push** to your fork: `git push origin feature/your-feature-name`
7. **Open a Pull Request** with a detailed description

### Guidelines

- Follow the existing code style and conventions
- Write meaningful commit messages following [Conventional Commits](https://www.conventionalcommits.org/)
- Add tests for new features and bug fixes
- Update documentation (including this README) for any user-facing changes
- Ensure all existing tests pass before submitting a PR
- One PR per feature or fix — keep changes focused

### Branch Naming

- `feature/<service>/<description>` — New features (e.g., `feature/backend/station-search`)
- `fix/<service>/<description>` — Bug fixes (e.g., `fix/frontend/map-marker-click`)
- `docs/<description>` — Documentation changes
- `refactor/<service>/<description>` — Code refactoring

### Code of Conduct

Please be respectful and constructive in all interactions. We follow the [Contributor Covenant](https://www.contributor-covenant.org/) Code of Conduct.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 ChargeShare

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

**Built with ❤️ for the EV community**

[Report Bug](https://github.com/your-org/chargeshare/issues) · [Request Feature](https://github.com/your-org/chargeshare/issues) · [Documentation](https://github.com/your-org/chargeshare/wiki)

</div>
