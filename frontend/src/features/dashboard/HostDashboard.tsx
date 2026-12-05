import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  IndianRupee,
  Zap,
  BatteryCharging,
  Plus,
  Trash2,
  Star,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { CITY_PRESETS, CONNECTOR_TYPES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Badge } from '@/components/reui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import { Skeleton } from '@/components/ui/skeleton';

interface HostAnalytics {
  totalStations: number;
  activeChargers: number;
  totalEarningsINR: number;
  totalEnergyKWh: number;
  totalSessions: number;
  avgRating: number;
  weeklySeries: Array<{ day: string; revenueINR: number; energyKWh: number }>;
}

const revenueChartConfig = {
  revenueINR: {
    label: 'Earnings (₹)',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig;

export const HostDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<HostAnalytics | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [hostBookings, setHostBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Station Dialog
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [cityKey, setCityKey] = useState('Mumbai');
  const [connectorType, setConnectorType] = useState('Type 2');
  const [powerOutputKW, setPowerOutputKW] = useState('11');
  const [pricePerKWh, setPricePerKWh] = useState('16');
  const [saving, setSaving] = useState(false);

  const loadHostWorkspace = async () => {
    setLoading(true);
    try {
      const [anRes, stRes, bkRes] = await Promise.all([
        api.get('/analytics/host'),
        api.get('/stations/my'),
        api.get('/bookings/host'),
      ]);
      setAnalytics(anRes.data.data);
      setStations(stRes.data.data || []);
      setHostBookings(bkRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostWorkspace();
  }, []);

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const preset = CITY_PRESETS[cityKey] || CITY_PRESETS.Mumbai;
    try {
      await api.post('/stations', {
        name,
        description: `Verified ${powerOutputKW}kW ${connectorType} charger with real-time smart metering.`,
        location: {
          coordinates: preset.coords,
          address,
          city: preset.city,
          state: preset.state,
          zipCode: preset.zipCode,
          country: 'India',
        },
        connectorType,
        powerOutputKW: parseFloat(powerOutputKW),
        pricePerKWh: parseFloat(pricePerKWh),
      });
      setAddOpen(false);
      setName('');
      setAddress('');
      await loadHostWorkspace();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (st: Station) => {
    const id = st._id || st.id;
    const nextStatus = st.status === 'active' ? 'maintenance' : 'active';
    try {
      await api.patch(`/stations/${id}`, { status: nextStatus });
      setStations((prev) =>
        prev.map((item) =>
          (item._id || item.id) === id ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteStation = async (id: string) => {
    try {
      await api.delete(`/stations/${id}`);
      await loadHostWorkspace();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Host Studio
            </h1>
            <Badge variant="success-light" size="sm">
              Host Partner
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage listed chargers, availability switches, tariff rates, and
            real-time earnings.
          </p>
        </div>

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-3.5" />
              List New Charger
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Publish EV Charging Station</DialogTitle>
              <DialogDescription>
                Add your home or commercial EVSE point to the ChargeShare map.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddStation} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="st-name">Station Name</Label>
                <Input
                  id="st-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Indiranagar Villa Fast Point"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Select value={cityKey} onValueChange={setCityKey}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(CITY_PRESETS).map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="st-addr">Street Address</Label>
                  <Input
                    id="st-addr"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="100 Feet Road"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Connector</Label>
                  <Select
                    value={connectorType}
                    onValueChange={setConnectorType}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CONNECTOR_TYPES.map((ct) => (
                        <SelectItem key={ct.value} value={ct.value}>
                          {ct.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="st-kw">Power (kW)</Label>
                  <Input
                    id="st-kw"
                    type="number"
                    step="0.1"
                    value={powerOutputKW}
                    onChange={(e) => setPowerOutputKW(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="st-price">Rate (₹/kWh)</Label>
                  <Input
                    id="st-price"
                    type="number"
                    step="0.5"
                    value={pricePerKWh}
                    onChange={(e) => setPricePerKWh(e.target.value)}
                    required
                  />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Publishing...' : 'Publish Station'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPI Frame */}
      <Frame>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Earnings</span>
              <IndianRupee className="size-4 text-success" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <div className="font-mono text-2xl font-semibold text-success">
                <AnimatedNumber
                  value={analytics?.totalEarningsINR ?? 0}
                  decimals={2}
                  prefix="₹"
                />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              From metered sessions
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '70ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Energy Supplied</span>
              <BatteryCharging className="size-4 text-info" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <div className="font-mono text-2xl font-semibold">
                <AnimatedNumber
                  value={analytics?.totalEnergyKWh ?? 0}
                  decimals={1}
                  suffix=" kWh"
                />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              {analytics?.totalSessions ?? 0} lifetime sessions
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '140ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Chargers</span>
              <Zap className="size-4 text-warning" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="font-mono text-2xl font-semibold tabular-nums">
                <AnimatedNumber value={analytics?.activeChargers ?? 0} /> /{' '}
                <AnimatedNumber value={analytics?.totalStations ?? 0} />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              MQTT heartbeat nominal
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '210ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Host Rating</span>
              <Star className="size-4 text-amber-400 fill-amber-400" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="font-mono text-2xl font-semibold">
                <AnimatedNumber value={analytics?.avgRating ?? 5} decimals={1} />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Across listed points
            </p>
          </FramePanel>
        </div>
      </Frame>

      {/* Station Management Table */}
      <Frame>
        <FrameHeader>
          <FrameTitle>Listed Charging Stations</FrameTitle>
          <FrameDescription>
            Toggle online availability in real time or remove stations
          </FrameDescription>
        </FrameHeader>
        <FramePanel className="p-0">
          {stations.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No stations listed under your account yet. Click "List New Charger"
              above.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Station</TableHead>
                  <TableHead>Connector</TableHead>
                  <TableHead>Power</TableHead>
                  <TableHead>Tariff</TableHead>
                  <TableHead>Sessions</TableHead>
                  <TableHead>Online</TableHead>
                  <TableHead className="text-right">Remove</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stations.map((st) => {
                  const id = st._id || st.id || '';
                  const isActive = st.status === 'active';
                  return (
                    <TableRow key={id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {st.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {st.location?.address}, {st.location?.city}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" size="sm">
                          {st.connectorType}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {st.powerOutputKW || st.powerOutput} kW
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums text-success">
                        ₹{st.pricePerKWh}/kWh
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {st.totalSessions || 0}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={isActive}
                            onCheckedChange={() => handleToggleStatus(st)}
                          />
                          <Badge
                            variant={
                              isActive ? 'success-light' : 'warning-light'
                            }
                            size="xs"
                          >
                            {isActive ? 'Active' : 'Maintenance'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteStation(id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </FramePanel>
      </Frame>

      {/* Revenue Chart + Incoming Reservations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Frame>
          <FrameHeader>
            <FrameTitle>7-Day Revenue</FrameTitle>
            <FrameDescription>
              Daily host payout settled across your chargers
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <ChartContainer config={revenueChartConfig} className="h-60">
              <BarChart data={analytics?.weeklySeries || []}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} width={38} />
                <ChartTooltip content={<ChartTooltipContent unit=" ₹" />} />
                <Bar
                  dataKey="revenueINR"
                  fill="var(--color-revenueINR)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>Recent Reservations at Your Chargers</FrameTitle>
            <FrameDescription>
              Live driver bookings linked to your stations
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="p-0">
            {hostBookings.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No driver reservations yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Station</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Est. Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hostBookings.slice(0, 6).map((b) => (
                    <TableRow key={b.id || b._id}>
                      <TableCell>
                        <div className="text-xs font-medium">
                          {b.station?.name || 'EV Charger'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {new Date(b.startTime).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            b.status === 'active'
                              ? 'success-light'
                              : b.status === 'confirmed'
                              ? 'info-light'
                              : 'secondary'
                          }
                          size="xs"
                        >
                          {b.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        ₹{(b.pricing?.total ?? b.estimatedCost ?? 0).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </FramePanel>
        </Frame>
      </div>
    </div>
  );
};
