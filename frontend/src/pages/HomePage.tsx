import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  MapPin,
  Gauge,
  SlidersHorizontal,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { Button } from '@/components/ui/button';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { StationSparkline } from '@/components/reui/station-sparkline';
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
  totalRevenueINR?: number;
  avgRating: number;
  citiesCount: number;
  cities: string[];
}

const GRID_DAILY_BARS = [
  { day: 'Mon', kwh: 210, cash: 3680 },
  { day: 'Tue', kwh: 265, cash: 4640 },
  { day: 'Wed', kwh: 240, cash: 4180 },
  { day: 'Thu', kwh: 315, cash: 5520 },
  { day: 'Fri', kwh: 360, cash: 6390 },
  { day: 'Sat', kwh: 295, cash: 5190 },
  { day: 'Sun', kwh: 342, cash: 6040 },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [liveWaveTick, setLiveWaveTick] = useState<number>(0);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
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

  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveWaveTick((t) => (t + 1) % 100);
    }, 1200);
    return () => window.clearInterval(id);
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

  const activeGridDay =
    hoveredBarIdx !== null
      ? GRID_DAILY_BARS[hoveredBarIdx]
      : GRID_DAILY_BARS[GRID_DAILY_BARS.length - 1];

  return (
    <div className="flex flex-col">
      {/* Ather-Inspired Dark Industrial Showroom Hero with Photorealistic Visual + Motion Graphics */}
      <section className="relative min-h-[82vh] flex items-center overflow-hidden bg-[#090B0E] text-white border-b border-white/10">
        <img
          src="/assets/hero-ev-charger.jpg"
          alt="ChargeShare smart wallbox EV charger connected to electric vehicle"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-90 scale-[1.01]"
        />

        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(9,11,14,0.96) 0%, rgba(9,11,14,0.84) 44%, rgba(9,11,14,0.22) 78%, rgba(9,11,14,0.35) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-36"
          style={{
            background:
              'linear-gradient(to top, rgba(9,11,14,0.96) 0%, transparent 100%)',
          }}
        />

        {/* Live Animated SVG Current Flow Overlay */}
        <svg
          className="pointer-events-none absolute inset-0 hidden lg:block h-full w-full opacity-75"
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle
            cx="875"
            cy="265"
            r="34"
            stroke="#00D67D"
            strokeWidth="1.5"
            className="animate-pulse-ring origin-[875px_265px]"
          />
          <path
            d="M875 320 C875 495, 760 565, 865 572 C950 578, 972 470, 1045 432"
            stroke="url(#evEnergyGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="10 14"
            className="animate-flow-dash"
          />
          <defs>
            <linearGradient
              id="evEnergyGrad"
              x1="875"
              y1="320"
              x2="1045"
              y2="432"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#00D67D" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#00D67D" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>

        {/* Hero Foreground */}
        <div className="container relative z-10 max-w-7xl py-14 md:py-20">
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.22em] text-[#00D67D]">
              <span className="inline-block size-2 rounded-full bg-[#00D67D] animate-pulse" />
              <span>Peer-to-Peer EV Charging Infrastructure</span>
            </div>

            <h1 className="font-brand text-4xl font-normal tracking-wide text-white sm:text-6xl lg:text-[4rem] lg:leading-[1.08]">
              Charge anywhere.
              <br />
              <span className="text-blue-400">Metered</span>{' '}
              <span className="text-[#00D67D]">in real time.</span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-lg">
              Discover verified neighborhood and fast DC chargers across your
              city. Lock a dedicated time slot, monitor live kW wattage over
              WebSockets, and settle per kilowatt-hour.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                className="bg-[#00D67D] hover:bg-[#00C070] text-[#090B0E] font-semibold px-6"
                onClick={() => navigate('/stations')}
              >
                <span>Explore Chargers</span>
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                onClick={() => navigate('/register')}
              >
                Host Your Charger
              </Button>
              <Button
                size="lg"
                variant="ghost"
                className="text-zinc-300 hover:bg-white/10 hover:text-white"
                onClick={() => navigate('/login')}
              >
                Demo Access
              </Button>
            </div>

            {/* Live Animated Spec Square Boxes */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div
                className="animate-card-reveal group rounded-xl border border-white/12 bg-[#0E1217]/85 backdrop-blur-md p-3.5 hover:border-[#00D67D]/60 hover:-translate-y-0.5 transition-all duration-300"
                style={{ animationDelay: '40ms' }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Active Chargers
                </span>
                <div className="mt-1 font-mono text-xl font-semibold text-[#00D67D]">
                  {stats ? <AnimatedNumber value={stats.activeStations} /> : '—'}
                </div>
              </div>

              <div
                className="animate-card-reveal group rounded-xl border border-white/12 bg-[#0E1217]/85 backdrop-blur-md p-3.5 hover:border-blue-400/60 hover:-translate-y-0.5 transition-all duration-300"
                style={{ animationDelay: '100ms' }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  <span className="text-blue-400">Metered</span> Energy
                </span>
                <div className="mt-1 font-mono text-xl font-semibold text-white">
                  {stats ? (
                    <AnimatedNumber
                      value={stats.totalEnergyKWh}
                      decimals={1}
                      suffix=" kWh"
                    />
                  ) : (
                    '—'
                  )}
                </div>
              </div>

              <div
                className="animate-card-reveal group rounded-xl border border-white/12 bg-[#0E1217]/85 backdrop-blur-md p-3.5 hover:border-[#00D67D]/60 hover:-translate-y-0.5 transition-all duration-300"
                style={{ animationDelay: '160ms' }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Host Payouts
                </span>
                <div className="mt-1 font-mono text-xl font-semibold text-[#00D67D]">
                  {stats ? (
                    <AnimatedNumber
                      value={stats.totalRevenueINR ?? 32450}
                      prefix="₹"
                    />
                  ) : (
                    '—'
                  )}
                </div>
              </div>

              <div
                className="animate-card-reveal group rounded-xl border border-white/12 bg-[#0E1217]/85 backdrop-blur-md p-3.5 hover:border-[#00D67D]/60 hover:-translate-y-0.5 transition-all duration-300"
                style={{ animationDelay: '220ms' }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Grid Rating
                </span>
                <div className="mt-1 font-mono text-xl font-semibold text-white">
                  {stats ? (
                    <AnimatedNumber
                      value={stats.avgRating}
                      decimals={1}
                      suffix=" / 5"
                    />
                  ) : (
                    '—'
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Station Network Section with Animated Cards, Sparkline Graphs & Cash Counters */}
      <section className="container max-w-6xl py-16 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-success mb-1.5">
              Live Grid Inventory
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Chargers ready in your city
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time availability, live load graphs, and instant tariff
              estimates synced from SQLite.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['all', ...(stats?.cities || ['Mumbai', 'Bengaluru', 'New Delhi', 'Gurugram'])].map(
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
            <div className="flex items-center gap-2.5">
              <Activity className="size-4 text-success" />
              <div>
                <FrameTitle>Verified Host Stations</FrameTitle>
                <FrameDescription>
                  Hover any load graph for hourly wattage & cash throughput
                </FrameDescription>
              </div>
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

          {/* Animated Station Boxes with Live Sparklines & Animated Cash Numbers */}
          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <FramePanel key={i} className="space-y-3">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-64" />
                    <Skeleton className="h-14 w-full" />
                  </FramePanel>
                ))
              : filteredStations.map((st, idx) => {
                  const id = st._id || st.id || '';
                  const powerKW = st.powerOutputKW || st.powerOutput || 7.4;
                  const est15kWh = Math.round(st.pricePerKWh * 15);
                  return (
                    <FramePanel
                      key={`${selectedCity}-${id}`}
                      style={{ animationDelay: `${idx * 75}ms` }}
                      className="animate-card-reveal group relative flex flex-col justify-between gap-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#00D67D]/60 hover:shadow-md"
                    >
                      {/* Subtle hover shimmer sweep along top edge */}
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="animate-scan-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-[#00D67D] to-transparent" />
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="relative flex size-2">
                              {!st.isOccupied && (
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00D67D] opacity-60" />
                              )}
                              <span
                                className={`relative inline-flex size-2 rounded-full ${
                                  st.isOccupied ? 'bg-amber-500' : 'bg-[#00D67D]'
                                }`}
                              />
                            </span>
                            <h3 className="text-sm font-semibold text-foreground">
                              {st.name}
                            </h3>
                          </div>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3 shrink-0" />
                            {st.location?.address || st.address},{' '}
                            {st.location?.city}
                          </p>
                        </div>

                        {/* Animated Cash Rate + 15 kWh Est. */}
                        <div className="text-right shrink-0">
                          <div className="font-mono text-base font-semibold text-foreground">
                            <AnimatedNumber
                              value={st.pricePerKWh}
                              decimals={st.pricePerKWh % 1 !== 0 ? 1 : 0}
                              prefix="₹"
                              durationMs={600}
                            />
                            <span className="text-[11px] font-normal text-muted-foreground">
                              /kWh
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-success tabular-nums">
                            ~
                            <AnimatedNumber
                              value={est15kWh}
                              prefix="₹"
                              durationMs={700}
                            />{' '}
                            / 15kWh
                          </div>
                        </div>
                      </div>

                      {/* Live Animated Station Load Graph */}
                      <StationSparkline
                        seedId={id}
                        powerKW={powerKW}
                        pricePerKWh={st.pricePerKWh}
                        tick={liveWaveTick}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <Zap className="size-3.5 text-success" />
                            {st.connectorType}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Gauge className="size-3.5" />
                            <AnimatedNumber
                              value={powerKW}
                              decimals={powerKW % 1 !== 0 ? 1 : 0}
                              suffix=" kW"
                              durationMs={600}
                            />
                          </span>
                          <Rating
                            rating={st.rating || 5}
                            size="sm"
                            showValue
                          />
                        </div>

                        <Button
                          size="xs"
                          className="group-hover:bg-[#00D67D] group-hover:text-[#090B0E] transition-colors"
                          onClick={() => navigate(`/stations/${id}`)}
                        >
                          <span>Reserve Slot</span>
                          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                        </Button>
                      </div>
                    </FramePanel>
                  );
                })}
          </div>

          {/* Network Weekly Throughput & Cash Volume Interactive Bar Graph */}
          <FramePanel className="mt-0.5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <TrendingUp className="size-3.5 text-success" />
                  <span>7-Day Network Throughput & Cash Volume</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Hover any day bar to inspect metered kWh and host cash volume
                </p>
              </div>

              <div className="flex items-center gap-5 rounded-lg border border-border bg-muted/40 px-3.5 py-2">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {activeGridDay.day} Energy
                  </span>
                  <span className="font-mono text-sm font-semibold text-foreground">
                    <AnimatedNumber
                      value={activeGridDay.kwh}
                      suffix=" kWh"
                      durationMs={350}
                    />
                  </span>
                </div>
                <div className="h-6 w-px bg-border" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {activeGridDay.day} Cash Settled
                  </span>
                  <span className="font-mono text-sm font-semibold text-success">
                    <AnimatedNumber
                      value={activeGridDay.cash}
                      prefix="₹"
                      durationMs={350}
                    />
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 items-end gap-2 h-24 pt-2">
              {GRID_DAILY_BARS.map((bar, idx) => {
                const heightPct = Math.round((bar.kwh / 380) * 100);
                const isSelected =
                  hoveredBarIdx === idx ||
                  (hoveredBarIdx === null && idx === GRID_DAILY_BARS.length - 1);
                return (
                  <button
                    key={bar.day}
                    type="button"
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                    className="group/bar flex h-full flex-col items-center justify-end gap-1.5 focus:outline-none"
                  >
                    <div className="relative flex w-full flex-1 items-end rounded-md bg-muted/40 overflow-hidden p-0.5">
                      <div
                        className={`w-full rounded-sm transition-all duration-500 ${
                          isSelected
                            ? 'bg-[#00D67D]'
                            : 'bg-foreground/20 group-hover/bar:bg-[#00D67D]/70'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono text-[10px] ${
                        isSelected
                          ? 'font-semibold text-foreground'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {bar.day}
                    </span>
                  </button>
                );
              })}
            </div>
          </FramePanel>

          <FrameFooter>
            <span>
              Showing {filteredStations.length} of {stations.length} active
              stations
            </span>
            <Link
              to="/stations"
              className="font-medium text-foreground hover:underline"
            >
              View all stations →
            </Link>
          </FrameFooter>
        </Frame>
      </section>

      {/* Precision Workflow Section */}
      <section className="border-t border-border bg-muted/25 py-16">
        <div className="container max-w-6xl grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div className="space-y-4">
            <p className="text-xs font-mono uppercase tracking-widest text-success">
              Engineering Flow
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Deterministic booking & live IoT metering
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every reservation locks a dedicated time window, authorizes the
              host’s smart charger relay, streams live voltage and wattage over
              WebSockets, and settles balances atomically when you unplug.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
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
                    <TimelineDate>01</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Search Type 2 AC or CCS2 DC fast chargers on the interactive
                    Leaflet map with real-time occupancy status.
                  </TimelineContent>
                </TimelineItem>

                <TimelineItem step={2}>
                  <TimelineSeparator />
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Reserve Dedicated Time Slot</TimelineTitle>
                    <TimelineDate>02</TimelineDate>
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
                    <TimelineDate>03</TimelineDate>
                  </TimelineHeader>
                  <TimelineContent>
                    Stream active kW, line voltage, amperage, and cumulative kWh
                    every 2 seconds with pause and resume control.
                  </TimelineContent>
                </TimelineItem>

                <TimelineItem step={4}>
                  <TimelineIndicator />
                  <TimelineHeader>
                    <TimelineTitle>Automated Wallet Settlement</TimelineTitle>
                    <TimelineDate>04</TimelineDate>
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
