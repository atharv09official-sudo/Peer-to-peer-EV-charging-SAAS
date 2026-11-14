/*
 * ChargeShare ESP32 Configuration
 * ================================
 * Copy this file to config.h and fill in your values.
 * DO NOT commit config.h to version control.
 */

#ifndef CONFIG_H
#define CONFIG_H

// ========================
// WiFi Configuration
// ========================
#define WIFI_SSID           "YourWiFiSSID"
#define WIFI_PASSWORD       "YourWiFiPassword"
#define WIFI_CONNECT_TIMEOUT 15000   // ms to wait for WiFi connection
#define WIFI_RETRY_DELAY    5000     // ms between WiFi reconnect attempts

// ========================
// MQTT Broker Configuration
// ========================
#define MQTT_BROKER_IP      "192.168.1.100"
#define MQTT_BROKER_PORT    1883
#define MQTT_USERNAME       ""       // Leave empty if no auth
#define MQTT_PASSWORD       ""       // Leave empty if no auth
#define MQTT_CLIENT_PREFIX  "chargeshare_esp32_"
#define MQTT_KEEPALIVE      60       // seconds
#define MQTT_QOS            1        // 0, 1, or 2
#define MQTT_RETRY_DELAY    5000     // ms between MQTT reconnect attempts

// ========================
// Station Configuration
// ========================
#define STATION_ID          "STN_001"
#define AUTH_TOKEN           "your-auth-token-here"
#define STATION_NAME        "My Home Charger"

// ========================
// Hardware Pin Configuration
// ========================

// Relay control (charging on/off)
#define RELAY_PIN           26
#define RELAY_ACTIVE_HIGH   true     // true = HIGH turns relay ON

// Current sensor (ACS712)
#define CURRENT_SENSOR_PIN  34       // ADC1 channel (GPIO 34)
#define ACS712_SENSITIVITY  0.066    // V/A for ACS712-30A (0.185 for 5A, 0.100 for 20A)
#define ACS712_ZERO_POINT   2.5      // Voltage at 0A (Vcc/2)
#define CURRENT_SAMPLES     100      // Number of ADC samples for averaging

// Voltage sensor (resistor divider)
#define VOLTAGE_SENSOR_PIN  35       // ADC1 channel (GPIO 35)
#define VOLTAGE_DIVIDER_R1  30000.0  // Top resistor (ohms) - 30kΩ
#define VOLTAGE_DIVIDER_R2  7500.0   // Bottom resistor (ohms) - 7.5kΩ
#define VOLTAGE_SAMPLES     100      // Number of ADC samples for averaging

// ========================
// LED Indicators
// ========================
#define LED_WIFI_PIN        2        // Built-in LED on most ESP32 boards
#define LED_MQTT_PIN        4        // External LED for MQTT status
#define LED_CHARGING_PIN    5        // External LED for charging status
#define LED_ERROR_PIN       18       // External LED for error indication

// ========================
// Timing Configuration
// ========================
#define HEARTBEAT_INTERVAL  30000    // ms — status publish interval
#define DATA_PUBLISH_INTERVAL 5000   // ms — session data publish interval during charging
#define SENSOR_READ_INTERVAL 1000    // ms — sensor reading interval
#define LED_BLINK_FAST      250      // ms — fast blink interval
#define LED_BLINK_SLOW      1000     // ms — slow blink interval
#define WATCHDOG_TIMEOUT    30       // seconds — watchdog timer timeout

// ========================
// OTA Update Configuration
// ========================
#define OTA_HOSTNAME        "chargeshare-esp32"
#define OTA_PASSWORD        "ota-update-password"
#define OTA_PORT            3232

// ========================
// EEPROM Configuration
// ========================
#define EEPROM_SIZE         512      // bytes
#define EEPROM_ENERGY_ADDR  0        // Address for cumulative energy (float, 4 bytes)
#define EEPROM_SESSIONS_ADDR 4       // Address for total session count (uint32_t, 4 bytes)
#define EEPROM_MAGIC_ADDR   8        // Address for magic number to validate EEPROM data
#define EEPROM_MAGIC_VALUE  0xC5A3   // Magic number for EEPROM validation

// ========================
// ADC Configuration
// ========================
#define ADC_RESOLUTION      4095.0   // 12-bit ADC
#define ADC_VREF            3.3      // Reference voltage

// ========================
// Safety Limits
// ========================
#define MAX_CURRENT_A       32.0     // Maximum allowed current (amps)
#define MAX_VOLTAGE_V       260.0    // Maximum allowed voltage (volts)
#define MIN_VOLTAGE_V       180.0    // Minimum allowed voltage (volts)
#define OVERCURRENT_TRIPS   3        // Number of overcurrent readings before shutdown
#define OVERVOLTAGE_TRIPS   3        // Number of overvoltage readings before shutdown

#endif // CONFIG_H
