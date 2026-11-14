export const USER_ROLES = {
  DRIVER: 'driver',
  HOST: 'host',
  ADMIN: 'admin',
} as const;

export const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const SESSION_STATUS = {
  INITIALIZING: 'initializing',
  CHARGING: 'charging',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  ERROR: 'error',
} as const;

export const TRANSACTION_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;

export const TRANSACTION_TYPE = {
  BOOKING_PAYMENT: 'booking-payment',
  HOST_PAYOUT: 'host-payout',
  REFUND: 'refund',
} as const;

export const CONNECTOR_TYPES = [
  'Type1',
  'Type2',
  'CCS1',
  'CCS2',
  'CHAdeMO',
  'Tesla',
  'GB/T',
  'ThreePin',
] as const;

export const STATION_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance',
} as const;

export const NOTIFICATION_TYPES = {
  BOOKING_CREATED: 'booking_created',
  BOOKING_CONFIRMED: 'booking_confirmed',
  BOOKING_CANCELLED: 'booking_cancelled',
  SESSION_STARTED: 'session_started',
  SESSION_COMPLETED: 'session_completed',
  SESSION_ERROR: 'session_error',
  PAYMENT_RECEIVED: 'payment_received',
  PAYOUT_SENT: 'payout_sent',
  REVIEW_RECEIVED: 'review_received',
  SYSTEM: 'system',
} as const;

export const SOCKET_EVENTS = {
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  JOIN_SESSION: 'join_session',
  LEAVE_SESSION: 'leave_session',
  SESSION_UPDATE: 'session_update',
  SESSION_COMPLETED: 'session_completed',
  SESSION_ERROR: 'session_error',
  NOTIFICATION: 'notification',
  STATION_STATUS: 'station_status',
} as const;

export const DEFAULT_SEARCH_RADIUS_KM = 10;
export const MAX_SEARCH_RADIUS_KM = 50;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const RAZORPAY_CURRENCY = 'INR';
export const MIN_BOOKING_DURATION_MINUTES = 30;
export const MAX_PHOTOS_PER_STATION = 10;
