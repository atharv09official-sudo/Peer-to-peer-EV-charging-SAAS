import { Request, Response } from 'express';
import { StationService } from '../services/station.service';
import { AuthRequest } from '../middleware/auth';

export class StationController {
  static async create(req: AuthRequest, res: Response) {
    try {
      const station = await StationService.createStation(req.body, req.userId!);
      res.status(201).json({ success: true, data: station });
    } catch (error: any) {
      res.status(400).json({ success: false, error: { message: error.message } });
    }
  }

  static async getNearby(req: Request, res: Response) {
    try {
      const lng = parseFloat(req.query.lng as string);
      const lat = parseFloat(req.query.lat as string);
      const radius = req.query.radius ? parseFloat(req.query.radius as string) : 20000;

      if (isNaN(lng) || isNaN(lat)) {
        res.status(400).json({ success: false, error: { message: 'Valid lng and lat query params are required' } });
        return;
      }

      const stations = await StationService.findNearby(lng, lat, radius);
      res.status(200).json({ success: true, data: stations });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: error.message } });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const stations = await StationService.getAllStations();
      res.status(200).json({ success: true, data: stations });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: error.message } });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const station = await StationService.getById(req.params.id);
      if (!station) {
        res.status(404).json({ success: false, error: { message: 'Station not found' } });
        return;
      }
      res.status(200).json({ success: true, data: station });
    } catch (error: any) {
      res.status(500).json({ success: false, error: { message: error.message } });
    }
  }
}
