# ChargeShare ESP32 Firmware

Firmware for the ESP32 microcontroller that manages physical EV charging stations on the ChargeShare peer-to-peer platform. It reads real-time current and voltage sensors, controls the charging relay, communicates with the backend over MQTT, and supports OTA firmware updates.

## Hardware Requirements

| Component | Specification | Purpose |
|---|---|---|
| ESP32 Dev Board | ESP-WROOM-32 or equivalent | Main controller |
| ACS712 Current Sensor | 30A module (or 5A/20A variant) | Measures charging current |
| Voltage Sensor Module | Resistor divider (30kΩ / 7.5kΩ) | Measures mains voltage |
| Relay Module | 5V single-channel, rated ≥ 32A | Controls charging circuit |
| LEDs (×4) | Standard 5mm with 220Ω resistors | Status indicators |
| Power Supply | 5V 2A USB or regulated | Powers ESP32 + sensors |
| Enclosure | IP65 rated (outdoor use) | Weather protection |

## Wiring Diagram

```
                    ┌─────────────────────────────────┐
                    │          ESP32 DevKit            │
                    │                                  │
  ACS712 OUT ──────►│ GPIO 34 (ADC1_CH6)   GPIO 26 ──►│──── Relay IN
  V-Divider OUT ───►│ GPIO 35 (ADC1_CH7)   GPIO  2 ──►│──── WiFi LED
                    │                       GPIO  4 ──►│──── MQTT LED
                    │                       GPIO  5 ──►│──── Charging LED
                    │                       GPIO 18 ──►│──── Error LED
                    │                                  │
                    │         3.3V ── VCC sensors       │
                    │         GND  ── GND common        │
                    └─────────────────────────────────┘

  Mains AC ──► ACS712 ──► Relay ──► EV Charger Connector
                │
                └── Voltage Divider ──► ESP32 GPIO 35

  IMPORTANT: The ACS712 is wired IN SERIES with the load.
             The voltage divider is wired IN PARALLEL across the mains.
```

### ACS712 Current Sensor Wiring

| ACS712 Pin | Connection |
|---|---|
| VCC | ESP32 5V (or 3.3V for 3.3V variants) |
| GND | Common GND |
| OUT | ESP32 GPIO 34 |
| IP+ | Mains Live (from breaker) |
| IP- | Relay input |

### Voltage Divider Wiring

```
Mains Live ──┬── R1 (30kΩ) ──┬── R2 (7.5kΩ) ──┬── GND
             │                │                 │
             │                └─► ESP32 GPIO 35  │
             │                                   │
             └───────────────────────────────────┘
```

> **Voltage at GPIO 35** = V_mains × R2 / (R1 + R2) = 240V × 7500 / 37500 = 48V  
> ⚠️ This is too high for the ESP32! Use a properly rated voltage sensor module or add a second divider stage. For safety, use a commercial AC voltage sensor module (e.g., ZMPT101B transformer-based module) instead of a raw resistor divider on mains voltage.

### Relay Wiring

| Relay Pin | Connection |
|---|---|
| VCC | ESP32 5V |
| GND | Common GND |
| IN | ESP32 GPIO 26 |
| COM | From ACS712 IP- |
| NO | To EV charger connector |

## Software Setup

### Prerequisites

1. **Arduino IDE** ≥ 2.0 or **PlatformIO**
2. **ESP32 Board Package** — Add `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json` to Board Manager URLs
3. Install board: **ESP32 Dev Module**

### Required Libraries

Install these via the Arduino Library Manager or PlatformIO:

| Library | Version | Purpose |
|---|---|---|
| PubSubClient | ≥ 2.8 | MQTT client |
| ArduinoJson | ≥ 7.0 | JSON serialization |
| ArduinoOTA | (built-in) | Over-the-air updates |
| EEPROM | (built-in) | Persistent storage |
| WiFi | (built-in) | WiFi connectivity |

### Configuration

1. Copy `config.example.h` to `config.h`:
   ```bash
   cp config.example.h config.h
   ```

2. Edit `config.h` with your values:
   - **WiFi**: Set `WIFI_SSID` and `WIFI_PASSWORD`
   - **MQTT**: Set `MQTT_BROKER_IP` to your server's IP address
   - **Station**: Set `STATION_ID` to the ID assigned by the ChargeShare platform
   - **Auth**: Set `AUTH_TOKEN` to the token from your station registration
   - **Pins**: Adjust GPIO pins if your wiring differs
   - **ACS712**: Set `ACS712_SENSITIVITY` based on your sensor variant:
     - 5A module: `0.185`
     - 20A module: `0.100`
     - 30A module: `0.066`

### Flashing

#### Arduino IDE

1. Open `firmware.ino` in Arduino IDE
2. Select **Board**: `ESP32 Dev Module`
3. Select the correct **Port**
4. Set **Upload Speed**: `921600`
5. Set **Partition Scheme**: `Default 4MB with spiffs`
6. Click **Upload**

#### PlatformIO

```bash
cd iot/esp32
pio run --target upload
```

#### OTA (Over-the-Air) Update

After the initial flash, subsequent updates can be done over WiFi:

1. Ensure the ESP32 is on the same network
2. In Arduino IDE: **Tools** → **Port** → Select the network port (e.g., `chargeshare-esp32 at 192.168.1.x`)
3. Upload as normal

Or via command line:
```bash
python -m espota -i <ESP32_IP> -p 3232 --auth=ota-update-password -f firmware.bin
```

## LED Status Indicators

| LED | Pin | Behavior | Meaning |
|---|---|---|---|
| WiFi | GPIO 2 | Solid ON | Connected to WiFi |
| WiFi | GPIO 2 | Fast blink (250ms) | Connecting to WiFi |
| WiFi | GPIO 2 | OFF | WiFi disconnected |
| MQTT | GPIO 4 | Solid ON | Connected to MQTT broker |
| MQTT | GPIO 4 | Slow blink (1s) | Connecting to MQTT |
| MQTT | GPIO 4 | OFF | MQTT disconnected |
| Charging | GPIO 5 | Solid ON | Charging session active |
| Charging | GPIO 5 | Slow blink (1s) | Charging paused |
| Charging | GPIO 5 | OFF | No active session |
| Error | GPIO 18 | Solid ON | Critical error (overcurrent/overvoltage) |
| Error | GPIO 18 | Fast blink (250ms) | Sensor error |
| Error | GPIO 18 | OFF | Normal operation |

## MQTT Topics

### Published by ESP32

| Topic | QoS | Retain | Interval | Payload |
|---|---|---|---|---|
| `station/{ID}/status` | 1 | Yes | 30s heartbeat | `{"station_id","status","voltage_v","uptime_s","firmware","ip","rssi","free_heap","cumulative_kwh","total_sessions","timestamp"}` |
| `station/{ID}/session/data` | 1 | No | 5s during charging | `{"station_id","session_id","power_w","voltage_v","current_a","energy_kwh","duration_s","timestamp"}` |

### Subscribed by ESP32

| Topic | QoS | Expected Payload |
|---|---|---|
| `station/{ID}/command` | 1 | `{"command":"start\|stop\|pause\|resume\|reboot\|status","session_id","auth_token","timestamp"}` |

## Troubleshooting

| Symptom | Possible Cause | Solution |
|---|---|---|
| WiFi LED keeps blinking | Wrong SSID/password | Check `config.h` WiFi settings |
| MQTT LED off | Broker unreachable | Verify broker IP and port, check firewall |
| Current reads 0 | ACS712 wiring issue | Check IP+/IP- connections, verify VCC |
| Voltage reads 0 | Divider not connected | Check resistor connections to GPIO 35 |
| Relay doesn't click | Wrong pin or wiring | Verify GPIO 26, check relay VCC (5V) |
| ESP32 keeps rebooting | Watchdog timeout | Check serial monitor for panic messages |
| OTA fails | Wrong password or port | Verify `OTA_PASSWORD` and network connectivity |

## Safety Warnings

> ⚠️ **DANGER: This device interfaces with mains electricity (110–240V AC).** Improper wiring can cause electrocution, fire, or equipment damage.

- All high-voltage wiring must be done by a qualified electrician
- Use appropriate circuit breakers and RCDs (residual current devices)
- Ensure the relay is rated for the expected current and voltage
- The enclosure must be properly grounded
- Test all safety cutoffs before connecting to a vehicle
- Never modify wiring while the circuit is energized
- Comply with all local electrical codes and regulations

## Architecture

```
ESP32 Firmware
├── WiFi Manager        — Connect/reconnect to WiFi
├── MQTT Client         — Connect to broker, publish/subscribe
├── Sensor Reader       — Read ACS712 (current) + voltage divider
├── Relay Controller    — Control charging relay with safety checks
├── Session Manager     — Track charging session state and energy
├── LED Controller      — Status indication via 4 LEDs
├── OTA Manager         — Handle over-the-air firmware updates
├── Watchdog            — Auto-reboot on hang
└── EEPROM Storage      — Persist cumulative energy + session count
```
