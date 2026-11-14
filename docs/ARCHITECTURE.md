# ChargeShare — Architecture Overview

ChargeShare is an open-source peer-to-peer EV charging platform connecting private EV charger hosts with EV drivers.

## High-Level System Architecture

```
┌─────────────────────────────────┐
│       Frontend (React SPA)      │
│  Vite + TS + Tailwind + Shadcn  │
└────────────────┬────────────────┘
                 │
       HTTP / WS (Socket.IO)
                 │
┌────────────────▼────────────────┐
│      Backend API Service        │
│  Node.js + Express + TypeScript │
└──────┬─────────┬─────────┬──────┘
       │         │         │
  Mongoose    ioredis    MQTT.js
       │         │         │
┌──────▼───┐ ┌───▼────┐ ┌──▼───────────────┐
│ MongoDB  │ │ Redis  │ │ Mosquitto Broker │
└──────▲───┘ └────────┘ └──────────▲───────┘
       │                           │
  Motor Driver                    MQTT
       │                           │
┌──────┴───────────────┐  ┌────────┴─────────┐
│ Data Analytics Svc   │  │  ESP32 Firmware  │
│  FastAPI (Python)    │  │  (Smart Charger) │
└──────────────────────┘  └──────────────────┘
```

## Core Components

1. **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Shadcn UI, Zustand, TanStack React Query, Leaflet.
2. **Backend**: Express.js REST API with Socket.IO for real-time live telemetry, MQTT bridge for IoT devices, Razorpay for payments, MongoDB for persistence.
3. **Data Service**: FastAPI microservice performing asynchronous MongoDB aggregation for platform-wide analytics and load forecasting.
4. **IoT Firmware**: ESP32 microcontroller with ACS712 current sensor and relay controller for automated, remote start/stop and continuous metering.
