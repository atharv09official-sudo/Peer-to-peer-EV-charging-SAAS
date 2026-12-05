import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  Wallet,
  BatteryCharging,
  Leaf,
  Calendar,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Compass,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/app/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Badge } from '@/components/reui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

interface DriverAnalytics {
  walletBalance: number;
  totalSessions: number;
  totalEnergyKWh: number;
  totalSpentINR: number;
  co2SavedKg: number;
  upcomingBookings: number;
  weeklySeries: Array<{ day: string; energyKWh: number; costINR: number }>;
}

interface TxRow {
  id: string;
  title: string;
  type: string;
  amount: number;
  status: string;
  created_at: string;
}

const chartConfig = {
  energyKWh: {
    label: 'Energy (kWh)',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig;

export const DriverDashboard: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState<DriverAnalytics | null>(null);
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState('500');
  const [topupBusy, setTopupBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [anRes, txRes] = await Promise.all([
        api.get('/analytics/driver'),
        api.get('/transactions/my'),
      ]);
      setAnalytics(anRes.data.data);
      setTransactions(txRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(topupAmount);
    if (!amt || amt <= 0) return;
    setTopupBusy(true);
    try {
      const res = await api.post('/wallet/topup', { amount: amt });
      if (res.data?.data) {
        updateUser(res.data.data);
      }
      setTopupOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setTopupBusy(false);
    }
  };

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Driver Dashboard
            </h1>
            <Badge variant="info-light" size="sm">
              EV Driver
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.name || user?.firstName || 'Driver'}. Track
            energy consumption, wallet balance, and CO₂ savings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Dialog open={topupOpen} onOpenChange={setTopupOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="size-3.5" />
                Add Wallet Credits
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Top Up ChargeShare Wallet</DialogTitle>
                <DialogDescription>
                  Add instant demo UPI credits to pay for EV charging sessions.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleTopup} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="topup-amt">Amount (₹)</Label>
                  <Input
                    id="topup-amt"
                    type="number"
                    min="50"
                    max="50000"
                    value={topupAmount}
                    onChange={(e) => setTopupAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  {[250, 500, 1000, 2000].map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      size="xs"
                      variant={
                        topupAmount === String(preset) ? 'default' : 'outline'
                      }
                      onClick={() => setTopupAmount(String(preset))}
                    >
                      +₹{preset}
                    </Button>
                  ))}
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={topupBusy}>
                    {topupBusy ? 'Processing...' : `Add ₹${topupAmount}`}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Button size="sm" onClick={() => navigate('/stations')}>
            <Compass className="size-3.5" />
            Find Charger
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <Frame>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Wallet Balance</span>
              <Wallet className="size-4 text-success" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <div className="font-mono text-2xl font-semibold text-success">
                <AnimatedNumber
                  value={analytics?.walletBalance ?? user?.walletBalance ?? 0}
                  decimals={2}
                  prefix="₹"
                />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Ready for instant settlement
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '70ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Energy Consumed</span>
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
              Across {analytics?.totalSessions ?? 0} sessions
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '140ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>CO₂ Offset</span>
              <Leaf className="size-4 text-success" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <div className="font-mono text-2xl font-semibold">
                <AnimatedNumber
                  value={analytics?.co2SavedKg ?? 0}
                  decimals={1}
                  suffix=" kg"
                />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              vs petrol equivalent
            </p>
          </FramePanel>

          <FramePanel className="animate-card-reveal space-y-1 hover:border-[#00D67D]/50 transition-colors" style={{ animationDelay: '210ms' }}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active / Upcoming</span>
              <Calendar className="size-4 text-warning" />
            </div>
            {loading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="font-mono text-2xl font-semibold">
                <AnimatedNumber value={analytics?.upcomingBookings ?? 0} />
              </div>
            )}
            <Link
              to="/bookings"
              className="inline-block text-[11px] font-medium text-foreground underline underline-offset-2"
            >
              Manage bookings →
            </Link>
          </FramePanel>
        </div>
      </Frame>

      {/* Chart + Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Frame>
          <FrameHeader>
            <FrameTitle>Weekly Energy Consumption</FrameTitle>
            <FrameDescription>
              Daily kWh delivered over the past 7 days
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <ChartContainer config={chartConfig} className="h-64">
              <BarChart data={analytics?.weeklySeries || []}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent unit=" kWh" />} />
                <Bar
                  dataKey="energyKWh"
                  fill="var(--color-energyKWh)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>Wallet & Session Ledger</FrameTitle>
            <FrameDescription>
              Recent top-ups and charging settlements
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="p-0">
            {transactions.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No wallet transactions yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.slice(0, 6).map((tx) => {
                    const isCredit = tx.amount >= 0;
                    return (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                                isCredit
                                  ? 'bg-success/10 text-success'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowDownLeft className="size-3.5" />
                              ) : (
                                <ArrowUpRight className="size-3.5" />
                              )}
                            </span>
                            <div>
                              <div className="text-xs font-medium text-foreground">
                                {tx.title}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {new Date(tx.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono text-xs font-semibold tabular-nums ${
                            isCredit ? 'text-success' : 'text-foreground'
                          }`}
                        >
                          {isCredit ? '+' : '-'}₹
                          {Math.abs(tx.amount).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </FramePanel>
        </Frame>
      </div>
    </div>
  );
};
