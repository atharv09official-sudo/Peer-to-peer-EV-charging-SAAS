import { logger } from '../utils/logger';
import { ChargingService } from '../services/charging.service';
import { getIO } from '../sockets';

export const handleMqttMessage = async (topic: string, message: Buffer) => {
  try {
    const payload = JSON.parse(message.toString());
    logger.debug(`MQTT received [${topic}]:`, payload);

    // Topic pattern: station/{id}/session/data
    if (topic.includes('/session/data')) {
      const parts = topic.split('/');
      const stationId = parts[1];

      if (payload.sessionId) {
        await ChargingService.recordTelemetry(payload.sessionId, {
          powerKW: payload.powerKW || (payload.power_w ? payload.power_w / 1000 : 0),
          voltageV: payload.voltageV || payload.voltage_v || 230,
          currentA: payload.currentA || payload.current_a || 0,
          energyKWh: payload.energyKWh || payload.energy_kwh || 0,
        });

        // Broadcast to WebSocket clients
        try {
          const io = getIO();
          io.of('/charging').to(`session:${payload.sessionId}`).emit('telemetry', payload);
        } catch (socketErr) {
          // Socket might not be ready or empty room
        }
      }
    }
  } catch (error) {
    logger.error('Error handling MQTT message:', error);
  }
};
