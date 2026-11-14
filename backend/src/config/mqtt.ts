import mqtt, { MqttClient, IClientOptions } from 'mqtt';
import { env } from './env';
import { logger } from '../utils/logger';

let mqttClient: MqttClient | null = null;

export const getMqttClientOptions = (): IClientOptions => ({
  clientId: `${env.MQTT_CLIENT_ID}-${Date.now()}`,
  username: env.MQTT_USERNAME || undefined,
  password: env.MQTT_PASSWORD || undefined,
  clean: true,
  connectTimeout: 10000,
  reconnectPeriod: 5000,
  keepalive: 60,
});

export const connectMqtt = (): MqttClient => {
  if (mqttClient && mqttClient.connected) {
    return mqttClient;
  }

  const options = getMqttClientOptions();
  mqttClient = mqtt.connect(env.MQTT_BROKER_URL, options);

  mqttClient.on('connect', () => {
    logger.info(`✅ MQTT connected to ${env.MQTT_BROKER_URL}`);
  });

  mqttClient.on('error', (error) => {
    logger.error('MQTT connection error:', error);
  });

  mqttClient.on('reconnect', () => {
    logger.info('MQTT reconnecting...');
  });

  mqttClient.on('close', () => {
    logger.warn('MQTT connection closed');
  });

  mqttClient.on('offline', () => {
    logger.warn('MQTT client offline');
  });

  return mqttClient;
};

export const getMqttClient = (): MqttClient | null => mqttClient;

export const disconnectMqtt = (): Promise<void> => {
  return new Promise((resolve) => {
    if (mqttClient) {
      mqttClient.end(false, () => {
        logger.info('MQTT disconnected gracefully');
        mqttClient = null;
        resolve();
      });
    } else {
      resolve();
    }
  });
};

export const MQTT_TOPICS = {
  STATION_STATUS: 'station/+/status',
  SESSION_DATA: 'station/+/session/data',
  SESSION_START: 'station/+/session/start',
  SESSION_STOP: 'station/+/session/stop',
  SESSION_COMMAND: 'station/{stationId}/command',
} as const;
