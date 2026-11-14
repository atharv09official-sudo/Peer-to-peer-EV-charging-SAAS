import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IPowerDataPoint {
  timestamp: Date;
  powerKW: number;
  voltageV: number;
  currentA: number;
  energyKWh: number;
  socPercent?: number;
  temperatureC?: number;
}

export interface IChargingSession extends Document {
  _id: mongoose.Types.ObjectId;
  booking: mongoose.Types.ObjectId;
  station: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  startTime?: Date;
  endTime?: Date;
  energyConsumedKWh: number;
  cost: number;
  pricePerKWh: number;
  powerData: IPowerDataPoint[];
  averagePowerKW: number;
  peakPowerKW: number;
  status: 'initializing' | 'charging' | 'paused' | 'completed' | 'error';
  errorMessage?: string;
  meterStartKWh?: number;
  meterEndKWh?: number;
  createdAt: Date;
  updatedAt: Date;
}

const powerDataPointSchema = new Schema<IPowerDataPoint>(
  {
    timestamp: { type: Date, required: true },
    powerKW: { type: Number, required: true },
    voltageV: { type: Number, required: true },
    currentA: { type: Number, required: true },
    energyKWh: { type: Number, required: true },
    socPercent: { type: Number },
    temperatureC: { type: Number },
  },
  { _id: false }
);

const chargingSessionSchema = new Schema<IChargingSession>(
  {
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
      index: true,
    },
    station: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Station reference is required'],
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    startTime: { type: Date },
    endTime: { type: Date },
    energyConsumedKWh: { type: Number, default: 0, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
    pricePerKWh: { type: Number, required: true, min: 0 },
    powerData: { type: [powerDataPointSchema], default: [] },
    averagePowerKW: { type: Number, default: 0 },
    peakPowerKW: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['initializing', 'charging', 'paused', 'completed', 'error'],
      default: 'initializing',
    },
    errorMessage: { type: String },
    meterStartKWh: { type: Number },
    meterEndKWh: { type: Number },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

chargingSessionSchema.virtual('durationMinutes').get(function (this: IChargingSession) {
  if (this.startTime && this.endTime) {
    return Math.round((this.endTime.getTime() - this.startTime.getTime()) / 60000);
  }
  if (this.startTime) {
    return Math.round((Date.now() - this.startTime.getTime()) / 60000);
  }
  return 0;
});

chargingSessionSchema.index({ status: 1 });
chargingSessionSchema.index({ user: 1, status: 1 });

const ChargingSession: Model<IChargingSession> = mongoose.model<IChargingSession>(
  'ChargingSession',
  chargingSessionSchema
);
export default ChargingSession;
