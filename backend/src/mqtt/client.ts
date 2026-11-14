import { connectMqtt, getMqttClient } from '../config/mqtt';
import { handleMqttMessage } from './handlers';
import { logger } from '../utils/logger';

export const initMqtt = () => {
  try {
    const client = connectMqtt();

    client.on('connect', () => {
      // Subscribe to station topics
      client.subscribe('station/+/status', (err) => {
        if (!err) logger.info('📡 Subscribed to station/+/status');
      });
      client.subscribe('station/+/session/+', (err) => {
        if (!err) logger.info('📡 Subscribed to station/+/session/+');
      });
    });

    client.on('message', (topic, message) => {
      handleMqttMessage(topic, message);
    });

    return client;
  } catch (error) {
    logger.error('Failed to initialize MQTT client:', error);
    return null;
  }
};
