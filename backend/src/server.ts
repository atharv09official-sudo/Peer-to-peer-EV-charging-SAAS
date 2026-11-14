import http from 'http';
import app from './app';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { initSockets } from './sockets';
import { initMqtt } from './mqtt/client';
import { logger } from './utils/logger';

const server = http.createServer(app);

// Initialize WebSockets
initSockets(server);

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Connect to MQTT Broker
    initMqtt();

    server.listen(env.PORT, () => {
      logger.info(`🚀 ChargeShare Backend running on http://localhost:${env.PORT}`);
      logger.info(`📡 API endpoint: http://localhost:${env.PORT}${env.API_PREFIX}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default server;
