// ============================================================================
// ChargeShare — P2P EV Charging Platform
// TypeScript Type Definitions
// ============================================================================

// ---------- Core Models ----------

export interface User {
  id?: string;
  _id?: string;
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role: 'driver' | 'host' | 'admin';
  avatar?: string;
  walletBalance?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StationLocation {
  type?: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface StationAvailability {
  days?: number[]; // 0 = Sunday, 6 = Saturday
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  isAvailable?: boolean;
}

export interface Station {
  id?: string;
  _id?: string;
  host?: User | any;
  name: string;
  description: string;
  address?: string;
  location: StationLocation;
  connectorType: string;
  powerOutput?: number; // kW
  powerOutputKW?: number; // kW
  pricePerKWh: number; // INR
  photos?: string[];
  images?: string[];
  availability?: StationAvailability | any;
  amenities?: string[];
  rating?: number;
  totalReviews?: number;
  reviewCount?: number;
  totalSessions?: number;
  isActive?: boolean;
  isOccupied?: boolean;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';

export interface Booking {
  id?: string;
  _id?: string;
  station: Station | any;
  user: User | any;
  date?: string;
  startTime: string;
  endTime: string;
  duration?: number; // minutes
  estimatedCost?: number;
  pricing?: {
    energyCost: number;
    platformFee: number;
    taxes: number;
    total: number;
  };
  status: BookingStatus;
  paymentId?: string;
  createdAt?: string;
}

export type ChargingSessionStatus = 'initializing' | 'charging' | 'paused' | 'completed' | 'error';

export interface PowerDataPoint {
  timestamp: string;
  power: number;  // kW
  energy: number; // kWh
}

export interface ChargingSession {
  id: string;
  booking: Booking | string;
  station: Station | string;
  user: User | string;
  startTime: string;
  endTime?: string;
  energyConsumed: number; // kWh
  currentPower: number;   // kW
  cost: number;
  status: ChargingSessionStatus;
  powerData: PowerDataPoint[];
}

export type TransactionType = 'booking-payment' | 'host-payout' | 'refund';
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export interface Transaction {
  id: string;
  payer: User | string;
  payee: User | string;
  amount: number;
  type: TransactionType;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: TransactionStatus;
  createdAt: string;
}

export interface Review {
  id: string;
  station: Station | string;
  user: User | string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

export type NotificationType = 'booking' | 'charging' | 'payment' | 'system';

export interface Notification {
  id: string;
  user: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// ---------- API Response Wrappers ----------

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  pagination: PaginationMeta;
}

// ---------- Auth Types ----------

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'driver' | 'host';
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

// ---------- Station Search / Filter ----------

export interface StationSearchParams {
  lat?: number;
  lng?: number;
  radius?: number; // km
  connectorType?: string;
  minPower?: number;
  maxPower?: number;
  maxPrice?: number;
}

// ---------- Create / Update DTOs ----------

export interface CreateStationInput {
  name: string;
  description: string;
  address: string;
  location: StationLocation;
  connectorType: string;
  powerOutput: number;
  pricePerKWh: number;
  images: string[];
  availability: StationAvailability;
  amenities: string[];
}

export interface UpdateStationInput extends Partial<CreateStationInput> {}

export interface CreateBookingInput {
  station: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface CreateReviewInput {
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
}

export interface StartChargingInput {
  bookingId: string;
}

// ---------- Real-time / Socket Events ----------

export interface ChargingDataEvent {
  sessionId: string;
  power: number;
  energy: number;
  cost: number;
  timestamp: string;
}

export interface NotificationEvent {
  notification: Notification;
}
