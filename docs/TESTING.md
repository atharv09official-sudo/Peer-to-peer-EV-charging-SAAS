# Testing Guide

## Backend Tests

Run Jest unit and integration tests:

```bash
cd backend
npm test
```

## Data Service Tests

Run Pytest async tests:

```bash
cd data-service
pytest
```

## E2E / Manual Flow

1. Register a host at `/register` and list a charger from `/host/dashboard`.
2. Register a driver at `/register`.
3. Discover the charger at `/stations` and reserve a slot.
4. Go to `/bookings`, click "Start Charging".
5. Observe live telemetry metrics on `/charging/:sessionId`.
