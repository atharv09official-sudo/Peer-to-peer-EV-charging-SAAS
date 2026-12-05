import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import {
  MapPin,
  Zap,
  Gauge,
  ArrowLeft,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { useAuthStore } from '@/app/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/reui/badge';
import { Rating } from '@/components/reui/rating';
import { Alert, AlertTitle, AlertDescription } from '@/components/reui/alert';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import {
  Stepper,
  StepperNav,
  StepperItem,
  StepperTrigger,
  StepperIndicator,
  StepperSeparator,
  StepperTitle,
  StepperPanel,
  StepperContent,
} from '@/components/reui/stepper';

interface StationReview {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface BookedSlot {
  id: string;
  start_time: string;
  end_time: string;
}

const pinIcon = L.divIcon({
  className: 'custom-ev-pin',
  html: `<div style="width:30px;height:30px;border-radius:9999px;background:#18181b;color:#fff;border:2px solid #10b981;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.28);">⚡</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const TIME_SLOTS = [
  { label: '08:00 - 09:00', hour: 8 },
  { label: '10:00 - 11:00', hour: 10 },
  { label: '12:00 - 13:00', hour: 12 },
  { label: '15:00 - 16:00', hour: 15 },
  { label: '18:00 - 19:00', hour: 18 },
  { label: '20:00 - 21:00', hour: 20 },
];

export const StationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [station, setStation] = useState<Station | null>(null);
  const [reviews, setReviews] = useState<StationReview[]>([]);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [loading, setLoading] = useState(true);

  // Booking Stepper state
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [selectedSlotHour, setSelectedSlotHour] = useState<number>(15);
  const [energyKWh, setEnergyKWh] = useState<number>(15);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadStationAndReviews = async () => {
    if (!id) return;
    try {
      const [stRes, revRes] = await Promise.all([
        api.get(`/stations/${id}`),
        api.get(`/stations/${id}/reviews`),
      ]);
      setStation(stRes.data.data);
      setReviews(revRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStationAndReviews();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/stations/${id}/slots`, { params: { date: selectedDate } })
      .then((res) => setBookedSlots(res.data.data || []))
      .catch(() => {});
  }, [id, selectedDate]);

  const handleBookNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingLoading(true);
    setBookingError('');
    try {
      const start = new Date(`${selectedDate}T${String(selectedSlotHour).padStart(2, '0')}:00:00`);
      const end = new Date(start.getTime() + 60 * 60000);

      await api.post('/bookings', {
        stationId: id,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        estimatedEnergyKWh: energyKWh,
      });

      navigate('/bookings');
    } catch (err: any) {
      setBookingError(
        err.response?.data?.detail?.message ||
          err.response?.data?.error?.message ||
          'Booking failed'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!reviewComment.trim()) return;
    setReviewSubmitting(true);
    try {
      await api.post(`/stations/${id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      setReviewRating(5);
      await loadStationAndReviews();
    } catch (err) {
      console.error(err);
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-6xl py-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!station) {
    return (
      <div className="container max-w-3xl py-16 text-center space-y-3">
        <h2 className="text-lg font-semibold">Station not found</h2>
        <Button variant="outline" onClick={() => navigate('/stations')}>
          Back to stations
        </Button>
      </div>
    );
  }

  const coords = station.location?.coordinates || [72.8295, 19.0596];
  const baseCost = energyKWh * station.pricePerKWh;
  const platformFee = baseCost * 0.05;
  const gst = baseCost * 0.1;
  const estimatedTotal = baseCost + platformFee + gst;

  const isHourBooked = (hour: number) =>
    bookedSlots.some((s) => {
      const h = new Date(s.start_time).getHours();
      return h === hour;
    });

  return (
    <div className="container max-w-6xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/stations"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to all chargers
        </Link>
        <Badge
          variant={station.isOccupied ? 'warning-light' : 'success-light'}
          size="sm"
        >
          {station.isOccupied ? 'Session Active' : 'Available for Booking'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        {/* Left: Station Specifications, Map & Reviews */}
        <div className="space-y-6">
          <Frame>
            <FramePanel className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <h1 className="text-xl font-semibold tracking-tight text-foreground">
                    {station.name}
                  </h1>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3.5 text-success shrink-0" />
                    {station.location?.address || station.address},{' '}
                    {station.location?.city}, {station.location?.state}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                    ₹{station.pricePerKWh}
                    <span className="text-xs font-normal text-muted-foreground">
                      /kWh
                    </span>
                  </div>
                  <div className="mt-1 flex items-center sm:justify-end gap-1.5">
                    <Rating rating={station.rating || 5} size="sm" showValue />
                    <span className="text-[11px] text-muted-foreground">
                      ({station.totalReviews || reviews.length})
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                {station.description}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Connector
                  </span>
                  <div className="mt-1 flex items-center gap-1 text-sm font-semibold">
                    <Zap className="size-3.5 text-success" />
                    {station.connectorType}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Power Rating
                  </span>
                  <div className="mt-1 flex items-center gap-1 font-mono text-sm font-semibold tabular-nums">
                    <Gauge className="size-3.5 text-info" />
                    {station.powerOutputKW || station.powerOutput} kW
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Sessions
                  </span>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                    {station.totalSessions || 0}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Host
                  </span>
                  <div className="mt-1 text-sm font-semibold truncate">
                    {station.host?.name || 'Verified Host'}
                  </div>
                </div>
              </div>

              {station.amenities && station.amenities.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Included Amenities
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {station.amenities.map((a) => (
                      <Badge key={a} variant="outline" size="sm">
                        <CheckCircle2 className="size-3 text-success" />
                        {a}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Mini Map */}
              <div className="h-52 overflow-hidden rounded-lg border border-border">
                <MapContainer
                  center={[coords[1], coords[0]]}
                  zoom={14}
                  scrollWheelZoom={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[coords[1], coords[0]]} icon={pinIcon} />
                </MapContainer>
              </div>
            </FramePanel>
          </Frame>

          {/* Driver Reviews */}
          <Frame>
            <FrameHeader className="flex-row items-center justify-between">
              <div>
                <FrameTitle>Driver Reviews</FrameTitle>
                <FrameDescription>
                  Verified feedback from EV drivers who charged here
                </FrameDescription>
              </div>
              <Badge variant="outline" size="sm">
                {reviews.length} reviews
              </Badge>
            </FrameHeader>

            <FramePanel className="space-y-4">
              {user && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">
                      Leave a review as {user.name}
                    </span>
                    <Rating
                      rating={reviewRating}
                      editable
                      onRatingChange={setReviewRating}
                      size="sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share charging speed, host access, or cable quality..."
                      required
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={reviewSubmitting}
                    >
                      {reviewSubmitting ? 'Posting...' : 'Post'}
                    </Button>
                  </div>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No reviews yet. Be the first to review this station!
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">
                          {rev.userName}
                        </span>
                        <Rating rating={rev.rating} size="sm" />
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </FramePanel>
          </Frame>
        </div>

        {/* Right: Interactive Reservation Stepper */}
        <div className="lg:sticky lg:top-20">
          <Frame>
            <FrameHeader>
              <FrameTitle>Reserve Charging Slot</FrameTitle>
              <FrameDescription>
                Lock in your dedicated window with instant relay authorization
              </FrameDescription>
            </FrameHeader>

            <FramePanel className="space-y-5">
              {bookingError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Reservation failed</AlertTitle>
                  <AlertDescription>{bookingError}</AlertDescription>
                </Alert>
              )}

              <Stepper value={step} onValueChange={setStep}>
                <StepperNav className="mb-5">
                  <StepperItem step={1}>
                    <StepperTrigger>
                      <StepperIndicator>1</StepperIndicator>
                      <StepperTitle>Slot</StepperTitle>
                    </StepperTrigger>
                    <StepperSeparator />
                  </StepperItem>
                  <StepperItem step={2}>
                    <StepperTrigger>
                      <StepperIndicator>2</StepperIndicator>
                      <StepperTitle>Energy</StepperTitle>
                    </StepperTrigger>
                    <StepperSeparator />
                  </StepperItem>
                  <StepperItem step={3}>
                    <StepperTrigger>
                      <StepperIndicator>3</StepperIndicator>
                      <StepperTitle>Confirm</StepperTitle>
                    </StepperTrigger>
                  </StepperItem>
                </StepperNav>

                <StepperPanel>
                  {/* Step 1: Date & Slot */}
                  <StepperContent value={1} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="slot-date">Charging Date</Label>
                      <Input
                        id="slot-date"
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Available 1-Hour Windows</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {TIME_SLOTS.map((slot) => {
                          const taken = isHourBooked(slot.hour);
                          const active = selectedSlotHour === slot.hour;
                          return (
                            <button
                              key={slot.hour}
                              type="button"
                              disabled={taken}
                              onClick={() => setSelectedSlotHour(slot.hour)}
                              className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-xs font-mono transition-colors ${
                                taken
                                  ? 'border-border bg-muted/50 text-muted-foreground line-through opacity-50 cursor-not-allowed'
                                  : active
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border hover:bg-muted/50'
                              }`}
                            >
                              <span>{slot.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <Button className="w-full" onClick={() => setStep(2)}>
                      Continue to Energy Estimate
                    </Button>
                  </StepperContent>

                  {/* Step 2: Energy Estimate */}
                  <StepperContent value={2} className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Estimated Energy Target</Label>
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {energyKWh} kWh
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={60}
                        step={5}
                        value={energyKWh}
                        onChange={(e) => setEnergyKWh(Number(e.target.value))}
                        className="w-full accent-primary cursor-pointer"
                      />
                      <div className="grid grid-cols-4 gap-1.5">
                        {[10, 15, 25, 40].map((val) => (
                          <Button
                            key={val}
                            type="button"
                            size="xs"
                            variant={energyKWh === val ? 'default' : 'outline'}
                            onClick={() => setEnergyKWh(val)}
                          >
                            {val} kWh
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-muted-foreground">
                        <span>
                          Energy ({energyKWh} kWh × ₹{station.pricePerKWh})
                        </span>
                        <span className="font-mono tabular-nums text-foreground">
                          ₹{baseCost.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Platform fee (5%)</span>
                        <span className="font-mono tabular-nums text-foreground">
                          ₹{platformFee.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>GST (10%)</span>
                        <span className="font-mono tabular-nums text-foreground">
                          ₹{gst.toFixed(2)}
                        </span>
                      </div>
                      <Separator className="my-1.5" />
                      <div className="flex justify-between font-semibold text-foreground">
                        <span>Estimated Total</span>
                        <span className="font-mono tabular-nums">
                          ₹{estimatedTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setStep(1)}
                      >
                        Back
                      </Button>
                      <Button className="flex-1" onClick={() => setStep(3)}>
                        Review Booking
                      </Button>
                    </div>
                  </StepperContent>

                  {/* Step 3: Confirm */}
                  <StepperContent value={3} className="space-y-4">
                    <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Station</span>
                        <span className="font-semibold text-foreground">
                          {station.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Schedule</span>
                        <span className="font-mono text-foreground">
                          {selectedDate} •{' '}
                          {String(selectedSlotHour).padStart(2, '0')}:00
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Target</span>
                        <span className="font-mono text-foreground">
                          {energyKWh} kWh ({station.connectorType})
                        </span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between font-semibold text-sm">
                        <span>Payable on Stop</span>
                        <span className="font-mono text-success">
                          ₹{estimatedTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <Alert variant="info">
                      <ShieldCheck />
                      <AlertTitle>Pay only for actual kWh</AlertTitle>
                      <AlertDescription>
                        Final billing settles automatically from your wallet
                        when you stop the live session.
                      </AlertDescription>
                    </Alert>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setStep(2)}
                        disabled={bookingLoading}
                      >
                        Back
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={handleBookNow}
                        disabled={bookingLoading}
                      >
                        <Clock className="size-4" />
                        {bookingLoading ? 'Reserving...' : 'Confirm Reservation'}
                      </Button>
                    </div>
                  </StepperContent>
                </StepperPanel>
              </Stepper>
            </FramePanel>
          </Frame>
        </div>
      </div>
    </div>
  );
};
