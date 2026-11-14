import { Booking, IBooking } from '../models/Booking';
import { Station } from '../models/Station';
import { env } from '../config/env';
import mongoose from 'mongoose';

export class BookingService {
  static async createBooking(userId: string, stationId: string, startTime: Date, endTime: Date, estimatedEnergyKWh: number) {
    const station = await Station.findById(stationId);
    if (!station) throw new Error('Station not found');

    // Conflict check
    const conflict = await Booking.findOne({
      station: stationId,
      status: { $in: ['pending', 'confirmed', 'active'] },
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } },
      ],
    });

    if (conflict) {
      throw new Error('This time slot is already booked');
    }

    const energyCost = estimatedEnergyKWh * station.pricePerKWh;
    const platformFee = (energyCost * env.PLATFORM_COMMISSION_PERCENT) / 100;
    const taxes = (energyCost + platformFee) * 0.18; // 18% GST
    const total = energyCost + platformFee + taxes;

    const booking = new Booking({
      station: new mongoose.Types.ObjectId(stationId),
      user: new mongoose.Types.ObjectId(userId),
      startTime,
      endTime,
      estimatedEnergyKWh,
      pricing: {
        energyCost,
        platformFee,
        taxes,
        total,
      },
      status: 'pending',
    });

    return await booking.save();
  }

  static async getUserBookings(userId: string) {
    return await Booking.find({ user: userId })
      .populate('station')
      .sort({ createdAt: -1 });
  }

  static async getHostBookings(hostId: string) {
    const stations = await Station.find({ host: hostId }).select('_id');
    const stationIds = stations.map(s => s._id);
    return await Booking.find({ station: { $in: stationIds } })
      .populate('user', 'firstName lastName email phone')
      .populate('station')
      .sort({ createdAt: -1 });
  }
}
