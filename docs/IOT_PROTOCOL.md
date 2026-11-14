# ChargeShare IoT Protocol

ESP32 microcontrollers communicate with the backend via Eclipse Mosquitto MQTT broker.

## Topics

| Topic | Direction | Frequency | Payload |
|---|---|---|---|
| `station/{id}/status` | Device -> Broker | Every 30s | `{"stationId": "...", "state": "available", "rssi": -65, "uptime": 3600}` |
| `station/{id}/session/data` | Device -> Broker | Every 5s (charging) | `{"stationId": "...", "sessionId": "...", "voltageV": 230, "currentA": 31.5, "powerKW": 7.24, "energyKWh": 2.15}` |
| `station/{id}/command` | Backend -> Device | On Demand | `{"command": "start" \| "stop", "sessionId": "..."}` |
