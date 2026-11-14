import { ChargingSession } from '../models/ChargingSession';
import { Booking } from '../models/Booking';
import { Station } from '../models/Station';
import mongoose from 'mongoose';

export class ChargingService {
  static async startSession(bookingId: string, userId: string) {
    const booking = await Booking.findById(bookingId).populate<{ station: any }>('station');
    if (!booking) throw new Error('Booking not found');
    if (booking.user.toString() !== userId) throw new Error('Unauthorized');

    let session = await ChargingSession.findOne({ booking: bookingId, status: { $in: ['initializing', 'charging'] } });
    if (session) return session;

    session = new ChargingSession({
      booking: booking._id,
      station: booking.station._id,
      user: new mongoose.Types.ObjectId(userId),
      startTime: new Date(),
      energyConsumedKWh: 0,
      cost: 0,
      pricePerKWh: booking.station.pricePerKWh,
      powerData: [],
      averagePowerKW: 0,
      peakPowerKW: 0,
      status: 'charging',
    });

    booking.status = 'active';
    await booking.save();
    return await session.save();
  }

  static async stopSession(sessionId: string, userId: string) {
    const session = await ChargingSession.findById(sessionId);
    if (!session) throw new Error('Session not found');

    session.status = 'completed';
    session.endTime = new Date();
    await session.save();

    await Booking.findByIdAndUpdate(session.booking, { status: 'completed' });
    return session;
  }

  static async recordTelemetry(sessionId: string, data: { powerKW: number; voltageV: number; currentA: number; energyKWh: number }) {
    const session = await ChargingSession.findById(sessionId);
    if (!session || session.status !== 'charging') return;

    session.energyConsumedKWh = data.energyKWh;
    session.cost = Number((data.energyKWh * session.pricePerKWh).toFixed(2));
    session.peakPowerKW = Math.max(session.peakPowerKW, data.powerKW);

    session.powerData.push({
      timestamp: new Date(),
      ...data,
    });

    // Keep powerData array bounded
    if (session.powerData.length > 500) {
      session.powerData = session.powerData.slice(-500);
    }

    return await session.save();
  }
}
