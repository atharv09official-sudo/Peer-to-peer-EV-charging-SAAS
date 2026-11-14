/*
 * ChargeShare — ESP32 Smart EV Charger Firmware
 * Hardware: ESP32-WROOM-32 / ESP32-S3
 * Sensors: ACS712 (Current), Voltage Divider / ZMPT101B (Voltage)
 * Actuator: Relay / Contactor
 * Communication: WiFi + MQTT 5.0
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include "config.example.h"

WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastHeartbeat = 0;
unsigned long lastTelemetry = 0;
bool isCharging = false;
String activeSessionId = "";
float cumulativeKWh = 0.0;

// Pin Definitions
#define RELAY_PIN 23
#define CURRENT_PIN 34
#define VOLTAGE_PIN 35
#define LED_STATUS_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_STATUS_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW); // Charger off by default

  setupWifi();
  client.setServer(MQTT_BROKER_HOST, MQTT_BROKER_PORT);
  client.setCallback(mqttCallback);
}

void setupWifi() {
  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected, IP: " + WiFi.localIP().toString());
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println("Message arrived on topic: " + String(topic));
  Serial.println("Payload: " + message);

  StaticJsonDocument<256> doc;
  deserializeJson(doc, message);

  const char* command = doc["command"];
  if (strcmp(command, "start") == 0) {
    isCharging = true;
    activeSessionId = doc["sessionId"].as<String>();
    digitalWrite(RELAY_PIN, HIGH);
    Serial.println("⚡ Charging started for session: " + activeSessionId);
  } else if (strcmp(command, "stop") == 0) {
    isCharging = false;
    digitalWrite(RELAY_PIN, LOW);
    Serial.println("🛑 Charging stopped for session: " + activeSessionId);
    activeSessionId = "";
  }
}

void reconnectMqtt() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientId = "ESP32-Charger-" + String(STATION_ID);
    if (client.connect(clientId.c_str(), MQTT_USER, MQTT_PASS)) {
      Serial.println("connected");
      String commandTopic = "station/" + String(STATION_ID) + "/command";
      client.subscribe(commandTopic.c_str());
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      delay(5000);
    }
  }
}

void loop() {
  if (!client.connected()) {
    reconnectMqtt();
  }
  client.loop();

  unsigned long now = millis();

  // Heartbeat every 30 seconds
  if (now - lastHeartbeat > 30000) {
    lastHeartbeat = now;
    StaticJsonDocument<128> doc;
    doc["stationId"] = STATION_ID;
    doc["state"] = isCharging ? "charging" : "available";
    doc["rssi"] = WiFi.RSSI();
    doc["uptime"] = millis() / 1000;

    char buffer[256];
    serializeJson(doc, buffer);
    String topic = "station/" + String(STATION_ID) + "/status";
    client.publish(topic.c_str(), buffer);
  }

  // Telemetry every 5 seconds while charging
  if (isCharging && (now - lastTelemetry > 5000)) {
    lastTelemetry = now;

    // Simulate sensor values (or read from ADC)
    float voltage = 230.0 + random(-20, 20) / 10.0;
    float current = 31.5 + random(-10, 10) / 10.0;
    float powerKW = (voltage * current) / 1000.0;
    cumulativeKWh += (powerKW * (5.0 / 3600.0));

    StaticJsonDocument<256> doc;
    doc["stationId"] = STATION_ID;
    doc["sessionId"] = activeSessionId;
    doc["voltageV"] = voltage;
    doc["currentA"] = current;
    doc["powerKW"] = powerKW;
    doc["energyKWh"] = cumulativeKWh;
    doc["timestamp"] = now;

    char buffer[256];
    serializeJson(doc, buffer);
    String topic = "station/" + String(STATION_ID) + "/session/data";
    client.publish(topic.c_str(), buffer);
  }
}
