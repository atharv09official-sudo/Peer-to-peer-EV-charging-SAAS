import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Zap,
  XCircle,
  Play,
  Activity,
  RotateCcw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Booking } from '@/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/reui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';

type BookingFilter = 'all' | 'confirmed' | 'active' | 'completed' | 'cancelled';

export const BookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<BookingFilter>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleStartCharging = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      const res = await api.post('/charging/start', { bookingId });
      const sessId = res.data.data._id || res.data.data.id;
      navigate(`/charging/${sessId}`);
    } catch (err: any) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      await fetchBookings();
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    filter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === filter);

  const counts = {
    all: bookings.length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    active: bookings.filter((b) => b.status === 'active').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
  };

  const statusBadgeVariant = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'info-light';
      case 'active':
        return 'success-light';
      case 'completed':
        return 'secondary';
      case 'cancelled':
        return 'destructive-light';
      default:
        return 'outline';
    }
  };

  return (
    <div className="container max-w-5xl py-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Bookings</h1>
          <p className="text-sm text-muted-foreground">
            Manage upcoming EV charging reservations and launch live telemetry
            sessions.
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/stations')}>
          <Zap className="size-3.5" />
          New Reservation
        </Button>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as BookingFilter)}
      >
        <TabsList variant="line">
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
          <TabsTrigger value="confirmed">
            Confirmed ({counts.confirmed})
          </TabsTrigger>
          <TabsTrigger value="active">Live ({counts.active})</TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({counts.completed})
          </TabsTrigger>
          <TabsTrigger value="cancelled">
            Cancelled ({counts.cancelled})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <Frame>
          <div className="space-y-1.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <FramePanel key={idx}>
                <Skeleton className="h-16 w-full" />
              </FramePanel>
            ))}
          </div>
        </Frame>
      ) : filtered.length === 0 ? (
        <Frame>
          <FramePanel className="py-14 text-center space-y-3">
            <Calendar className="size-8 mx-auto text-muted-foreground" />
            <h3 className="text-sm font-semibold">No bookings in this view</h3>
            <p className="text-xs text-muted-foreground">
              Find an available charger near you to reserve a dedicated slot.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/stations')}
            >
              Browse Stations
            </Button>
          </FramePanel>
        </Frame>
      ) : (
        <Frame>
          <FrameHeader>
            <FrameTitle>Reservation Ledger</FrameTitle>
            <FrameDescription>
              Real-time reservation status synchronized with SQLite
            </FrameDescription>
          </FrameHeader>
          <div className="space-y-1.5">
            {filtered.map((b: any) => {
              const bookingId = b._id || b.id || '';
              const stationObj =
                typeof b.station === 'object' && b.station ? b.station : null;
              const stationName = stationObj?.name || 'EV Charger';
              const stationId = stationObj?.id || b.stationId;
              const isBusy = busyId === bookingId;

              return (
                <FramePanel
                  key={bookingId}
                  className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {stationName}
                      </h3>
                      <Badge
                        variant={statusBadgeVariant(b.status)}
                        size="xs"
                      >
                        {b.status.toUpperCase()}
                      </Badge>
                      {stationObj?.connectorType && (
                        <Badge variant="outline" size="xs">
                          {stationObj.connectorType} •{' '}
                          {stationObj.powerOutputKW || stationObj.powerOutput}{' '}
                          kW
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {new Date(b.startTime).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        –{' '}
                        {new Date(b.endTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span>•</span>
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        ₹{(b.pricing?.total ?? b.estimatedCost ?? 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {b.status === 'confirmed' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleCancelBooking(bookingId)}
                        >
                          <XCircle className="size-3.5" />
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleStartCharging(bookingId)}
                        >
                          <Play className="size-3.5" />
                          {isBusy ? 'Starting...' : 'Start Charging'}
                        </Button>
                      </>
                    )}

                    {b.status === 'active' && (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() =>
                          b.sessionId
                            ? navigate(`/charging/${b.sessionId}`)
                            : handleStartCharging(bookingId)
                        }
                      >
                        <Activity className="size-3.5" />
                        Open Live Telemetry
                      </Button>
                    )}

                    {(b.status === 'completed' || b.status === 'cancelled') &&
                      stationId && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/stations/${stationId}`)}
                        >
                          <RotateCcw className="size-3.5" />
                          Book Again
                        </Button>
                      )}
                  </div>
                </FramePanel>
              );
            })}
          </div>
        </Frame>
      )}
    </div>
  );
};
