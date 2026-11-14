import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../../lib/socket';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Zap, BatteryCharging, Gauge, DollarSign } from 'lucide-react';

export const ChargingSessionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [telemetry, setTelemetry] = useState<{
    powerKW: number;
    voltageV: number;
    currentA: number;
    energyKWh: number;
  }>({
    powerKW: 7.2,
    voltageV: 230,
    currentA: 31.3,
    energyKWh: 3.4,
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    socket.emit('join-session', sessionId);

    socket.on('telemetry', (data: any) => {
      setTelemetry({
        powerKW: data.powerKW || (data.power_w ? data.power_w / 1000 : 7.2),
        voltageV: data.voltageV || 230,
        currentA: data.currentA || 31.3,
        energyKWh: data.energyKWh || 3.4,
      });
    });

    return () => {
      socket.emit('leave-session', sessionId);
      socket.off('telemetry');
    };
  }, [sessionId]);

  const handleStopCharging = async () => {
    setLoading(true);
    try {
      await api.post('/charging/stop', { sessionId });
      alert('Charging session completed!');
      navigate('/bookings');
    } catch (err: any) {
      alert('Failed to stop session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <Card>
        <CardHeader className="text-center">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full text-xs font-semibold mx-auto mb-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>LIVE SESSION IN PROGRESS</span>
          </div>
          <CardTitle className="text-2xl font-bold">Real-time Charging Monitor</CardTitle>
          <p className="text-sm text-muted-foreground">Session ID: {sessionId}</p>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-card border border-border/50 text-center">
              <Gauge className="h-6 w-6 mx-auto text-emerald-500 mb-2" />
              <div className="text-2xl font-bold">{telemetry.powerKW.toFixed(1)} kW</div>
              <div className="text-xs text-muted-foreground">Active Power</div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/50 text-center">
              <BatteryCharging className="h-6 w-6 mx-auto text-emerald-500 mb-2" />
              <div className="text-2xl font-bold">{telemetry.energyKWh.toFixed(2)} kWh</div>
              <div className="text-xs text-muted-foreground">Energy Delivered</div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/50 text-center">
              <Zap className="h-6 w-6 mx-auto text-blue-500 mb-2" />
              <div className="text-2xl font-bold">{telemetry.voltageV.toFixed(0)} V</div>
              <div className="text-xs text-muted-foreground">Line Voltage</div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border/50 text-center">
              <DollarSign className="h-6 w-6 mx-auto text-amber-500 mb-2" />
              <div className="text-2xl font-bold">₹{(telemetry.energyKWh * 15).toFixed(1)}</div>
              <div className="text-xs text-muted-foreground">Est. Cost</div>
            </div>
          </div>

          <div className="pt-4">
            <Button
              variant="destructive"
              className="w-full py-6 text-base font-semibold"
              onClick={handleStopCharging}
              disabled={loading}
            >
              {loading ? 'Stopping...' : 'Stop Charging Session'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
