import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  Zap,
  BatteryCharging,
  Gauge,
  IndianRupee,
  Pause,
  Play,
  Square,
  ArrowLeft,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { connectSessionTelemetry, TelemetryPacket } from '@/lib/socket';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/reui/badge';
import { Alert, AlertTitle, AlertDescription } from '@/components/reui/alert';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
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

interface ChartPoint {
  time: string;
  powerKW: number;
  energyKWh: number;
}

interface SessionMeta {
  id: string;
  stationName: string;
  stationCity: string;
  connectorType: string;
  maxPowerKW: number;
  pricePerKWh: number;
  status: 'charging' | 'paused' | 'completed' | 'error';
  powerKW: number;
  voltageV: number;
  currentA: number;
  energyKWh: number;
  cost: number;
}

const chartConfig = {
  powerKW: {
    label: 'Power (kW)',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig;

export const ChargingSessionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [meta, setMeta] = useState<SessionMeta | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [telemetry, setTelemetry] = useState({
    powerKW: 7.4,
    voltageV: 230,
    currentA: 32.1,
    energyKWh: 0.2,
    cost: 3.0,
    status: 'charging' as 'charging' | 'paused' | 'completed' | 'error',
  });
  const [series, setSeries] = useState<ChartPoint[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    api
      .get(`/charging/${sessionId}`)
      .then((res) => {
        const d: SessionMeta = res.data.data;
        setMeta(d);
        setTelemetry({
          powerKW: d.powerKW,
          voltageV: d.voltageV,
          currentA: d.currentA,
          energyKWh: d.energyKWh,
          cost: d.cost,
          status: d.status,
        });
        setSeries([
          {
            time: new Date().toLocaleTimeString([], {
              minute: '2-digit',
              second: '2-digit',
            }),
            powerKW: d.powerKW,
            energyKWh: d.energyKWh,
          },
        ]);
      })
      .catch(() => {});

    const disconnect = connectSessionTelemetry(
      sessionId,
      (packet: TelemetryPacket) => {
        setTelemetry({
          powerKW: packet.powerKW,
          voltageV: packet.voltageV,
          currentA: packet.currentA,
          energyKWh: packet.energyKWh,
          cost: packet.cost,
          status: packet.status,
        });
        setSeries((prev) => {
          const next = [
            ...prev,
            {
              time: new Date(packet.timestamp).toLocaleTimeString([], {
                minute: '2-digit',
                second: '2-digit',
              }),
              powerKW: packet.powerKW,
              energyKWh: packet.energyKWh,
            },
          ];
          return next.slice(-24);
        });
      },
      setWsConnected
    );

    return () => {
      disconnect();
    };
  }, [sessionId]);

  const handlePauseResume = async () => {
    if (!sessionId) return;
    setActionLoading(true);
    try {
      if (telemetry.status === 'paused') {
        await api.post(`/charging/${sessionId}/resume`);
        setTelemetry((t) => ({ ...t, status: 'charging' }));
      } else {
        await api.post(`/charging/${sessionId}/pause`);
        setTelemetry((t) => ({ ...t, status: 'paused', powerKW: 0 }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStopCharging = async () => {
    if (!sessionId) return;
    setActionLoading(true);
    try {
      await api.post('/charging/stop', { sessionId });
      navigate('/bookings');
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const timelineStep =
    telemetry.status === 'completed'
      ? 4
      : telemetry.status === 'charging' || telemetry.status === 'paused'
      ? 3
      : 2;

  return (
    <div className="container max-w-6xl py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/bookings')}
        >
          <ArrowLeft className="size-3.5" />
          Back to Bookings
        </Button>

        <div className="flex items-center gap-2">
          <Badge
            variant={wsConnected ? 'success-light' : 'warning-light'}
            size="sm"
          >
            {wsConnected ? (
              <Wifi className="size-3" />
            ) : (
              <WifiOff className="size-3" />
            )}
            {wsConnected ? 'WebSocket Live' : 'Reconnecting'}
          </Badge>
          <Badge
            variant={
              telemetry.status === 'charging'
                ? 'success'
                : telemetry.status === 'paused'
                ? 'warning'
                : 'secondary'
            }
            size="sm"
          >
            {telemetry.status.toUpperCase()}
          </Badge>
        </div>
      </div>

      {/* Main Session Frame */}
      <Frame>
        <FrameHeader className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/assets/charging-electricity.gif"
              alt="Live charging"
              className="size-10 rounded-lg border border-border bg-card p-1 object-contain"
            />
            <div>
              <FrameTitle className="text-base">
                {meta?.stationName || 'Live Charging Telemetry'}
              </FrameTitle>
              <FrameDescription className="font-mono">
                Session {sessionId} • {meta?.connectorType || 'Type 2'} • Tariff ₹
                {meta?.pricePerKWh || 15}/kWh
              </FrameDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {telemetry.status !== 'completed' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePauseResume}
                  disabled={actionLoading}
                >
                  {telemetry.status === 'paused' ? (
                    <>
                      <Play className="size-3.5" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="size-3.5" />
                      Pause
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="destructive-solid"
                  onClick={handleStopCharging}
                  disabled={actionLoading}
                >
                  <Square className="size-3.5" />
                  Stop & Settle
                </Button>
              </>
            )}
          </div>
        </FrameHeader>

        {/* 4 Telemetry KPI Panels */}
        <div className="grid grid-cols-2 gap-1.5 md:grid-cols-4">
          <FramePanel className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Power</span>
              <Gauge className="size-4 text-success" />
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {telemetry.powerKW.toFixed(2)} kW
            </div>
            <p className="text-[11px] text-muted-foreground">
              Max rated {meta?.maxPowerKW || 7.4} kW
            </p>
          </FramePanel>

          <FramePanel className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Energy Delivered</span>
              <BatteryCharging className="size-4 text-info" />
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {telemetry.energyKWh.toFixed(2)} kWh
            </div>
            <p className="text-[11px] text-muted-foreground">
              Metered every 2s
            </p>
          </FramePanel>

          <FramePanel className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Line Grid</span>
              <Zap className="size-4 text-warning" />
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {telemetry.voltageV.toFixed(0)} V
            </div>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {telemetry.currentA.toFixed(1)} A current draw
            </p>
          </FramePanel>

          <FramePanel className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Accrued Cost</span>
              <IndianRupee className="size-4 text-foreground" />
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-success">
              ₹{telemetry.cost.toFixed(2)}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Auto-settles on stop
            </p>
          </FramePanel>
        </div>

        {/* Live Telemetry Chart + Session Timeline */}
        <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-[1.6fr_1fr]">
          <FramePanel className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">
                  Real-Time Power Curve (kW)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Streaming live telemetry packets over FastAPI WebSocket
                </p>
              </div>
              <Badge variant="outline" size="xs" className="font-mono">
                {series.length} samples
              </Badge>
            </div>

            <ChartContainer config={chartConfig} className="h-60">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="fillPower" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-powerKW)"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-powerKW)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  tickFormatter={(v) => `${v}`}
                />
                <ChartTooltip content={<ChartTooltipContent unit=" kW" />} />
                <Area
                  type="monotone"
                  dataKey="powerKW"
                  stroke="var(--color-powerKW)"
                  strokeWidth={2}
                  fill="url(#fillPower)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ChartContainer>
          </FramePanel>

          <FramePanel className="space-y-4">
            <h3 className="text-sm font-semibold">Session Lifecycle</h3>
            <Timeline value={timelineStep}>
              <TimelineItem step={1}>
                <TimelineSeparator />
                <TimelineIndicator />
                <TimelineHeader>
                  <TimelineTitle>Booking Verified</TimelineTitle>
                  <TimelineDate>Done</TimelineDate>
                </TimelineHeader>
                <TimelineContent>
                  Reservation slot & wallet balance validated.
                </TimelineContent>
              </TimelineItem>

              <TimelineItem step={2}>
                <TimelineSeparator />
                <TimelineIndicator />
                <TimelineHeader>
                  <TimelineTitle>Contactor Relay Closed</TimelineTitle>
                  <TimelineDate>Done</TimelineDate>
                </TimelineHeader>
                <TimelineContent>
                  Charger initialized at {telemetry.voltageV.toFixed(0)}V AC/DC.
                </TimelineContent>
              </TimelineItem>

              <TimelineItem step={3}>
                <TimelineSeparator />
                <TimelineIndicator />
                <TimelineHeader>
                  <TimelineTitle>
                    {telemetry.status === 'paused'
                      ? 'Session Paused'
                      : 'Energy Delivery Active'}
                  </TimelineTitle>
                  <TimelineDate>
                    {telemetry.status === 'completed' ? 'Done' : 'Live'}
                  </TimelineDate>
                </TimelineHeader>
                <TimelineContent>
                  {telemetry.energyKWh.toFixed(2)} kWh delivered so far.
                </TimelineContent>
              </TimelineItem>

              <TimelineItem step={4}>
                <TimelineIndicator />
                <TimelineHeader>
                  <TimelineTitle>Settlement & Receipt</TimelineTitle>
                  <TimelineDate>
                    {telemetry.status === 'completed' ? 'Settled' : 'Pending'}
                  </TimelineDate>
                </TimelineHeader>
                <TimelineContent>
                  Final kWh billed to wallet when session stops.
                </TimelineContent>
              </TimelineItem>
            </Timeline>

            {telemetry.status === 'completed' && (
              <Alert variant="success">
                <Zap />
                <AlertTitle>Session Completed</AlertTitle>
                <AlertDescription>
                  Total {telemetry.energyKWh.toFixed(2)} kWh settled for ₹
                  {telemetry.cost.toFixed(2)}.
                </AlertDescription>
              </Alert>
            )}
          </FramePanel>
        </div>
      </Frame>
    </div>
  );
};
