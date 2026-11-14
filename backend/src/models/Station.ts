import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IAvailabilitySlot {
  dayOfWeek: number; // 0=Sunday, 6=Saturday
  startTime: string; // "08:00"
  endTime: string;   // "20:00"
  isAvailable: boolean;
}

export interface IStation extends Document {
  _id: mongoose.Types.ObjectId;
  host: mongoose.Types.ObjectId;
  name: string;
  description: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  connectorType: string;
  powerOutputKW: number;
  pricePerKWh: number;
  photos: string[];
  amenities: string[];
  availability: IAvailabilitySlot[];
  status: 'active' | 'inactive' | 'maintenance';
  rating: number;
  totalReviews: number;
  totalSessions: number;
  totalEnergyDeliveredKWh: number;
  isVerified: boolean;
  mqttDeviceId?: string;
  instructions?: string;
  createdAt: Date;
  updatedAt: Date;
}

const availabilitySlotSchema = new Schema<IAvailabilitySlot>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false }
);

const stationSchema = new Schema<IStation>(
  {
    host: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Host reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 1000,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: [true, 'Coordinates are required'],
        validate: {
          validator: function (coords: number[]) {
            return (
              coords.length === 2 &&
              coords[0] >= -180 && coords[0] <= 180 &&
              coords[1] >= -90 && coords[1] <= 90
            );
          },
          message: 'Invalid coordinates. Must be [longitude, latitude]',
        },
      },
      address: { type: String, required: [true, 'Address is required'] },
      city: { type: String, required: [true, 'City is required'] },
      state: { type: String, required: [true, 'State is required'] },
      zipCode: { type: String, required: [true, 'Zip code is required'] },
      country: { type: String, default: 'India' },
    },
    connectorType: {
      type: String,
      required: [true, 'Connector type is required'],
      enum: ['Type1', 'Type2', 'CCS1', 'CCS2', 'CHAdeMO', 'Tesla', 'GB/T', 'ThreePin'],
    },
    powerOutputKW: {
      type: Number,
      required: [true, 'Power output is required'],
      min: [1, 'Power output must be at least 1 kW'],
      max: [350, 'Power output cannot exceed 350 kW'],
    },
    pricePerKWh: {
      type: Number,
      required: [true, 'Price per kWh is required'],
      min: [0, 'Price cannot be negative'],
    },
    photos: [{ type: String }],
    amenities: [{ type: String }],
    availability: {
      type: [availabilitySlotSchema],
      default: () =>
        Array.from({ length: 7 }, (_, i) => ({
          dayOfWeek: i,
          startTime: '08:00',
          endTime: '22:00',
          isAvailable: true,
        })),
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance'],
      default: 'active',
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalSessions: { type: Number, default: 0 },
    totalEnergyDeliveredKWh: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    mqttDeviceId: { type: String },
    instructions: { type: String, maxlength: 500 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

stationSchema.index({ location: '2dsphere' });
stationSchema.index({ status: 1 });
stationSchema.index({ connectorType: 1 });
stationSchema.index({ pricePerKWh: 1 });
stationSchema.index({ rating: -1 });
stationSchema.index({ host: 1, status: 1 });

const Station: Model<IStation> = mongoose.model<IStation>('Station', stationSchema);
export default Station;
