import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  MapPin,
  Gauge,
  SlidersHorizontal,
  Activity,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { Button } from '@/components/ui/button';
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

const CHARGER_PROFILES = [
  {
    id: 'ac-home',
    label: 'Home AC',
    powerKW: 7.4,
    voltage: '230 V',
    current: '32 A',
    rangePerHr: '+42 km/hr',
    tariff: '₹14/kWh',
    fillPct: 32,
  },
  {
    id: 'ac-express',
    label: 'Express AC',
    powerKW: 22.0,
    voltage: '400 V',
    current: '32 A',
    rangePerHr: '+125 km/hr',
    tariff: '₹18/kWh',
    fillPct: 64,
  },
  {
    id: 'dc-fast',
    label: 'DC Fast',
    powerKW: 50.0,
    voltage: '400 V',
    current: '125 A',
    rangePerHr: '+280 km/hr',
    tariff: '₹22/kWh',
    fillPct: 96,
  },
] as const;

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [activeProfileIdx, setActiveProfileIdx] = useState<number>(1);
  const [liveWaveTick, setLiveWaveTick] = useState<number>(0);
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

  // Subtle 60fps-feel telemetry heartbeat for realistic motion graphics
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveWaveTick((t) => (t + 1) % 100);
    }, 1200);
    return () => window.clearInterval(id);
  }, []);

  const activeProfile = CHARGER_PROFILES[activeProfileIdx];
  const jitterPower = (
    activeProfile.powerKW +
    Math.sin(liveWaveTick * 0.9) * (activeProfile.powerKW * 0.018)
  ).toFixed(1);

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
      {/* Ather-Inspired Dark Industrial Showroom Hero with Photorealistic Visual + Motion Graphics */}
      <section className="relative min-h-[82vh] flex items-center overflow-hidden bg-[#090B0E] text-white border-b border-white/10">
        {/* Photorealistic EV Charger & Car Backdrop */}
        <img
          src="/assets/hero-ev-charger.jpg"
          alt="ChargeShare smart wallbox EV charger connected to electric vehicle"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-90 scale-[1.01]"
        />

        {/* Editorial Scrim for crisp contrast on left typography rail */}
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

        {/* Live Animated SVG Current Flow Overlay aligned toward right-center hardware */}
        <svg
          className="pointer-events-none absolute inset-0 hidden lg:block h-full w-full opacity-75"
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Ambient glow pulse near charger ring */}
          <circle
            cx="875"
            cy="265"
            r="34"
            stroke="#00D67D"
            strokeWidth="1.5"
            className="animate-pulse-ring origin-[875px_265px]"
          />
          {/* Animated energy flow path from wallbox down toward vehicle port */}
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

        {/* Hero Foreground Content */}
        <div className="container relative z-10 max-w-7xl py-14 md:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-end">
            {/* Left Rail: Precision Headline + Actions + Interactive Hardware Mode HUD */}
            <div className="max-w-xl space-y-6">
              <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.22em] text-[#00D67D]">
                <span className="inline-block size-2 rounded-full bg-[#00D67D] animate-pulse" />
                <span>Peer-to-Peer EV Charging Infrastructure</span>
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-6xl lg:leading-[1.04]">
                Charge anywhere.
                <br />
                <span className="text-[#00D67D]">Metered in real time.</span>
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

              {/* Interactive Realism Telemetry HUD */}
              <div className="pt-4">
                <div className="rounded-xl border border-white/12 bg-[#0E1217]/85 backdrop-blur-md p-4 space-y-3.5 shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/charging-electricity.gif"
                        alt="Live charging"
                        className="size-5 rounded object-contain bg-white/10 p-0.5"
                      />
                      <span className="text-xs font-medium text-zinc-200">
                        Live Charge Curve Simulation
                      </span>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5 border border-white/10">
                      {CHARGER_PROFILES.map((prof, idx) => (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => setActiveProfileIdx(idx)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            idx === activeProfileIdx
                              ? 'bg-[#00D67D] text-[#090B0E]'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {prof.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Animated Power Progress Bar */}
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#00D67D] transition-all duration-500"
                      style={{ width: `${activeProfile.fillPct}%` }}
                    />
                    <div className="animate-scan-sweep absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                  </div>

                  <div className="grid grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        Output
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#00D67D]">
                        {jitterPower} kW
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        Line Grid
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-white">
                        {activeProfile.voltage}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        Range Rate
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-white">
                        {activeProfile.rangePerHr}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                        Tariff
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-zinc-200">
                        {activeProfile.tariff}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Bottom Spec Strip (Live SQLite Telemetry Stats) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 lg:justify-self-end lg:max-w-sm w-full">
              <div className="rounded-xl border border-white/10 bg-[#0E1217]/75 backdrop-blur-md p-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Active Chargers
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#00D67D]">
                  {stats ? stats.activeStations : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0E1217]/75 backdrop-blur-md p-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Metered Energy
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                  {stats ? `${stats.totalEnergyKWh.toLocaleString()} kWh` : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0E1217]/75 backdrop-blur-md p-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Sessions
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                  {stats ? stats.totalSessions.toLocaleString() : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0E1217]/75 backdrop-blur-md p-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Grid Rating
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                  {stats ? `${stats.avgRating.toFixed(1)} / 5` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Station Network Section */}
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
              Real-time availability synced from our SQLite node & smart meter
              streams.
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
                  Select any station to inspect open slots and reserve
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
                            <span
                              className={`size-2 rounded-full ${
                                st.isOccupied ? 'bg-amber-500' : 'bg-[#00D67D]'
                              }`}
                            />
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
