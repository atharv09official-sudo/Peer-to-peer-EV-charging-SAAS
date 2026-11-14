# ChargeShare API Documentation

Base URL: `http://localhost:5000/api/v1`

## Authentication

- `POST /auth/register` — Register a driver or host
- `POST /auth/login` — Login and receive JWT tokens
- `GET /auth/me` — Get current user profile (requires `Bearer <token>`)

## Stations

- `GET /stations` — List all active stations
- `GET /stations/nearby?lng=...&lat=...&radius=...` — Geospatial search for nearby stations
- `GET /stations/:id` — Station details
- `POST /stations` — Create a station (requires host auth)

## Bookings

- `POST /bookings` — Create a time slot reservation
- `GET /bookings/my` — Get authenticated driver's bookings
- `GET /bookings/host` — Get host's station reservations

## Charging Sessions & IoT

- `POST /charging/start` — Start charging session
- `POST /charging/stop` — Stop charging session and compute billing
- WebSocket namespace: `/charging` (`join-session` and `telemetry` events)

## Payments

- `POST /payments/create-order` — Create Razorpay order for booking
- `POST /payments/verify` — Verify cryptographic signature from Razorpay
