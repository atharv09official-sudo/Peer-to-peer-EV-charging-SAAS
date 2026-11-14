import { Server, Socket } from 'socket.io';
import { logger } from '../utils/logger';

export const registerChargingSocket = (io: Server) => {
  const chargingNamespace = io.of('/charging');

  chargingNamespace.on('connection', (socket: Socket) => {
    logger.info(`🔌 Socket connected to /charging: ${socket.id}`);

    socket.on('join-session', (sessionId: string) => {
      socket.join(`session:${sessionId}`);
      logger.info(`Socket ${socket.id} joined room session:${sessionId}`);
    });

    socket.on('leave-session', (sessionId: string) => {
      socket.leave(`session:${sessionId}`);
      logger.info(`Socket ${socket.id} left room session:${sessionId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected from /charging: ${socket.id}`);
    });
  });

  return chargingNamespace;
};
