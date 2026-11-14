import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: z.string().min(10),
    role: z.enum(['driver', 'host']).default('driver'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string(),
  }),
});

export const createStationSchema = z.object({
  body: z.object({
    name: z.string().min(3),
    description: z.string().min(10),
    location: z.object({
      coordinates: z.tuple([z.number(), z.number()]), // [lng, lat]
      address: z.string().min(5),
      city: z.string().min(2),
      state: z.string().min(2),
      zipCode: z.string().min(3),
      country: z.string().default('India'),
    }),
    connectorType: z.string().min(2),
    powerOutputKW: z.number().positive(),
    pricePerKWh: z.number().positive(),
    amenities: z.array(z.string()).optional(),
    availability: z.array(
      z.object({
        dayOfWeek: z.number().min(0).max(6),
        startTime: z.string(),
        endTime: z.string(),
        isAvailable: z.boolean().default(true),
      })
    ).optional(),
    mqttDeviceId: z.string().optional(),
  }),
});

export const createBookingSchema = z.object({
  body: z.object({
    stationId: z.string(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    estimatedEnergyKWh: z.number().positive().default(10),
  }),
});
