import crypto from 'crypto';
import { Types } from 'mongoose';

export const generateOTP = (length: number = 6): string => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

export const generateToken = (bytes: number = 32): string => {
  return crypto.randomBytes(bytes).toString('hex');
};

export const toObjectId = (id: string): Types.ObjectId => {
  return new Types.ObjectId(id);
};

export const isValidObjectId = (id: string): boolean => {
  return Types.ObjectId.isValid(id);
};

export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const calculateChargingCost = (
  energyKWh: number,
  pricePerKWh: number,
  commissionPercent: number
): { subtotal: number; commission: number; total: number; hostPayout: number } => {
  const subtotal = Math.round(energyKWh * pricePerKWh * 100) / 100;
  const commission = Math.round(subtotal * (commissionPercent / 100) * 100) / 100;
  const total = subtotal;
  const hostPayout = Math.round((subtotal - commission) * 100) / 100;
  return { subtotal, commission, total, hostPayout };
};

export const formatCurrency = (amount: number, currency: string = 'INR'): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
  }).format(amount);
};

export const paginateQuery = (page: number = 1, limit: number = 10) => {
  const skip = (page - 1) * limit;
  return { skip, limit: Math.min(limit, 100) };
};

export const buildPaginationResponse = (
  total: number,
  page: number,
  limit: number
) => {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
};

export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const sanitizeFilename = (filename: string): string => {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
};

export const minutesToMs = (minutes: number): number => minutes * 60 * 1000;
export const hoursToMs = (hours: number): number => hours * 60 * 60 * 1000;

export const isTimeSlotAvailable = (
  existingSlots: Array<{ startTime: Date; endTime: Date }>,
  newStart: Date,
  newEnd: Date
): boolean => {
  return !existingSlots.some(
    (slot) => newStart < slot.endTime && newEnd > slot.startTime
  );
};
