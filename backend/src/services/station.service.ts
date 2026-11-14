import { Station, IStation } from '../models/Station';
import mongoose from 'mongoose';

export class StationService {
  static async createStation(data: Partial<IStation>, hostId: string) {
    const station = new Station({
      ...data,
      host: new mongoose.Types.ObjectId(hostId),
    });
    return await station.save();
  }

  static async findNearby(lng: number, lat: number, maxDistanceMeters: number = 20000) {
    return await Station.find({
      status: 'active',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: maxDistanceMeters,
        },
      },
    }).populate('host', 'firstName lastName email phone');
  }

  static async getAllStations(query: Record<string, any> = {}) {
    return await Station.find(query).populate('host', 'firstName lastName email');
  }

  static async getById(id: string) {
    return await Station.findById(id).populate('host', 'firstName lastName email phone');
  }
}
