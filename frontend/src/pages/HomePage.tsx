import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  MapPin,
  Gauge,
  Activity,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/reui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FrameFooter,
} from '@/components/reui/frame';
import { Rating } from '@/components/reui/rating';
import {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineSeparator,
  TimelineHeader,
  TimelineTitle,
  TimelineDate,
  TimelineContent,
} from '@/components/reui/timeline';
import { Skeleton } from '@/components/ui/skeleton';

interface OverviewStats {
  totalStations: number;
  activeStations: number;
  totalSessions: number;
  totalEnergyKWh: number;
  avgRating: number;
  citiesCount: number;
  cities: string[];
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/analytics/overview'), api.get('/stations')])
      .then(([statsRes, stationsRes]) => {
        if (!active) return;
        setStats(statsRes.data.data);
        setStations(stationsRes.data.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredStations =
    selectedCity === 'all'
      ? stations.slice(0, 4)
      : stations
          .filter(
            (s) =>
              (s.location?.city || '').toLowerCase() ===
              selectedCity.toLowerCase()
          )
          .slice(0, 4);

  return (
    <div className="flex flex-col">
      {/* Architectural Editorial Hero */}
      <section className="relative border-b border-border overflow-hidden">
        <div className="reui-grid-bg absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]" />
        <div className="container relative z-10 max-w-6xl py-16 md:py-24">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center gap-5">
            <Link
              to="/stations"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground shadow-xs hover:bg-muted/60 transition-colors"
            >
              <span className="size-1.5 rounded-full bg-success" />
              <span>
                {stats
                  ? `${stats.activeStations} verified chargers online across ${stats.citiesCount} cities`
                  : 'Live Peer-to-Peer EV Charging Network'}
              </span>
              <span className="h-3 w-px bg-border" />
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                Explore <ArrowRight className="size-3" />
              </span>
            </Link>

            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Neighborhood EV charging, booked in seconds and metered live.
            </h1>

            <p className="max-w-xl text-sm text-muted-foreground leading-relaxed sm:text-base text-pretty">
              ChargeShare connects EV drivers with verified private and commercial
              chargers. Reserve exact time windows, stream real-time kW telemetry,
              and settle per kilowatt-hour.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/stations')}>
                <span>Find Chargers</span>
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/register')}
              >
                Host Your Charger
              </Button>
            </div>
          </div>

          {/* Live Network Metrics Strip */}
          <div className="mt-14">
            <Frame>
              <div className="grid grid-cols-2 gap-1.5 md:grid-cols-4">
                <FramePanel className="py-3.5 px-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Active Chargers
                  </span>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-semibold tabular-nums font-mono">
                      {stats ? stats.activeStations : '—'}
                    </span>
                    <Badge variant="success-light" size="xs">
                      Live
                    </Badge>
                  </div>
                </FramePanel>

                <FramePanel className="py-3.5 px-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Energy Delivered
                  </span>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-semibold tabular-nums font-mono">
                      {stats
                        ? `${stats.totalEnergyKWh.toLocaleString()} kWh`
                        : '—'}
                    </span>
                  </div>
                </FramePanel>

                <FramePanel className="py-3.5 px-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Verified Sessions
                  </span>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-semibold tabular-nums font-mono">
                      {stats ? stats.totalSessions.toLocaleString() : '—'}
                    </span>
                  </div>
                </FramePanel>

                <FramePanel className="py-3.5 px-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Avg Station Rating
                  </span>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-2xl font-semibold tabular-nums font-mono">
                      {stats ? stats.avgRating.toFixed(1) : '—'}
                    </span>
                    {stats && <Rating rating={stats.avgRating} size="sm" />}
                  </div>
                </FramePanel>
              </div>
            </Frame>
          </div>
        </div>
      </section>

      {/* Dynamic Live Station Directory Preview */}
      <section className="container max-w-6xl py-14 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="outline" size="sm" className="mb-2">
              <Activity className="size-3 text-success" />
              Live Inventory
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight">
              Available chargers across India
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time availability pulled directly from our SQLite node & IoT
              telemetry state.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['all', ...(stats?.cities || ['Mumbai', 'Bengaluru', 'New Delhi', 'Pune'])].map(
              (city) => (
                <Button
                  key={city}
                  size="xs"
                  variant={selectedCity === city ? 'default' : 'outline'}
                  onClick={() => setSelectedCity(city)}
                >
                  {city === 'all' ? 'All Cities' : city}
                </Button>
              )
            )}
          </div>
        </div>

        <Frame>
          <FrameHeader className="flex-row items-center justify-between">
            <div>
              <FrameTitle>Verified Host Stations</FrameTitle>
              <FrameDescription>
                Select any charger to inspect live slot calendar and reserve
              </FrameDescription>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={() => navigate('/stations')}
            >
              <SlidersHorizontal className="size-3" />
              Full Map & Filters
            </Button>
          </FrameHeader>

          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <FramePanel key={i} className="space-y-3">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-64" />
                    <Skeleton className="h-10 w-full" />
                  </FramePanel>
                ))
              : filteredStations.map((st) => {
                  const id = st._id || st.id || '';
                  return (
                    <FramePanel
                      key={id}
                      className="flex flex-col justify-between gap-4 hover:border-foreground/25 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-foreground">
                              {st.name}
                            </h3>
                            <Badge
                              variant={
                                st.isOccupied ? 'warning-light' : 'success-light'
                              }
                              size="xs"
                            >
                              {st.isOccupied ? 'In Use' : 'Available'}
                            </Badge>
                          </div>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3 shrink-0" />
                            {st.location?.address || st.address},{' '}
                            {st.location?.city}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                            ₹{st.pricePerKWh}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            /kWh
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <Zap className="size-3.5 text-success" />
                            {st.connectorType}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Gauge className="size-3.5" />
                            {st.powerOutputKW || st.powerOutput} kW
                          </span>
                          <Rating
                            rating={st.rating || 5}
                            size="sm"
                            showValue
                          />
                        </div>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => navigate(`/stations/${id}`)}
                        >
                          Reserve Slot
                          <ArrowRight className="size-3" />
                        </Button>
                      </div>
                    </FramePanel>
                  );
                })}
          </div>

          <FrameFooter>
            <span>Showing {filteredStations.length} of {stations.length} active stations</span>
            <Link
              to="/stations"
              className="font-medium text-foreground hover:underline"
            >
              View all stations →
            </Link>
          </FrameFooter>
        </Frame>
      </section>

      {/* Workflow Architecture using ReUI Timeline */}
      <section className="border-t border-border bg-muted/25 py-14">
        <div className="container max-w-6xl grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div className="space-y-4">
            <Badge variant="info-light" size="sm">
              End-to-End Architecture
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight">
              Built for deterministic booking & live IoT metering
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every reservation creates a dedicated time window, authorizes the
              host’s smart ESP32 relay, streams live voltage/current readings over
              WebSockets, and settles balances atomically when you unplug.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" onClick={() => navigate('/login')}>
                Try Demo Account
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/stations')}
              >
                Browse Map
              </Button>
            </div>
          </div>

          <Frame>
            <FramePanel>
              <Timeline value={4}>
                <TimelineItem step={1}>
                  <TimelineSeparator />
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Filter by Connector & Power</TimelineTitle>
                    <TimelineDate>Step 01</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Search Type 2 AC or CCS2 DC fast chargers on the interactive
                    Leaflet map with real-time occupancy badges.
                  </TimelineContent>
                </TimelineItem>

                <TimelineItem step={2}>
                  <TimelineSeparator />
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Reserve Dedicated Time Slot</TimelineTitle>
                    <TimelineDate>Step 02</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Pick your arrival window and estimated kWh target with
                    transparent GST & platform fee breakdown.
                  </TimelineContent>
                </TimelineItem>

                <TimelineItem step={3}>
                  <TimelineSeparator />
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Live WebSocket Telemetry</TimelineTitle>
                    <TimelineDate>Step 03</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Stream active kW, line voltage, amperage, and cumulative kWh
                    every 2 seconds with pause/resume control.
                  </TimelineContent>
                </TimelineItem>

                <TimelineItem step={4}>
                  <TimelineSeparator />
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Automated Wallet Settlement</TimelineTitle>
                    <TimelineDate>Step 04</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Upon session completion, driver wallet and host earnings
                    update immediately with full ledger history.
                  </TimelineContent>
                </TimelineItem>
              </Timeline>
            </FramePanel>
          </Frame>
        </div>
      </section>
    </div>
  );
};
