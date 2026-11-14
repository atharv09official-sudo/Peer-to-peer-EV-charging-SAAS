import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { useAuthStore } from '../../app/store';
import { Zap, BatteryCharging, Compass } from 'lucide-react';

export const DriverDashboard: React.FC = () => {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Driver Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.name || user?.firstName || 'Driver'}!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Wallet Balance</CardTitle>
            <Zap className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{user?.walletBalance || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Available for charging</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <BatteryCharging className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Active</div>
            <p className="text-xs text-muted-foreground mt-1">Ready to charge</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            <Compass className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              <Link to="/stations">Find a Station</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/bookings">View Bookings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
