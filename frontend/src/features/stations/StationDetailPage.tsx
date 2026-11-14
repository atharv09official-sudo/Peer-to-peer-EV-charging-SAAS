import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Station } from '../../types';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { MapPin } from 'lucide-react';
import { useAuthStore } from '../../app/store';

export const StationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [station, setStation] = useState<Station | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStation = async () => {
      try {
        const res = await api.get(`/stations/${id}`);
        setStation(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStation();
  }, [id]);

  const handleBookNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingLoading(true);
    try {
      const now = new Date();
      const startTime = new Date(now.getTime() + 15 * 60000); // 15 mins from now
      const endTime = new Date(startTime.getTime() + 60 * 60000); // 1 hour duration

      await api.post('/bookings', {
        stationId: id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        estimatedEnergyKWh: 15,
      });

      navigate(`/bookings`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading station details...</div>;
  if (!station) return <div className="text-center py-20">Station not found</div>;

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-bold">{station.name}</CardTitle>
              <div className="flex items-center text-sm text-muted-foreground mt-1">
                <MapPin className="h-4 w-4 mr-1 text-emerald-500" />
                {station.location?.address || station.address || 'Address'}, {station.location?.city || 'City'}, {station.location?.state || 'State'}
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-emerald-500">₹{station.pricePerKWh}</span>
              <span className="text-sm text-muted-foreground"> / kWh</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-muted-foreground">{station.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-muted/40 p-4 rounded-xl">
            <div>
              <span className="text-xs text-muted-foreground">Connector Type</span>
              <p className="font-semibold">{station.connectorType}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Power Output</span>
              <p className="font-semibold">{station.powerOutputKW || station.powerOutput || 7.4} kW</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Total Sessions</span>
              <p className="font-semibold">{station.totalSessions || 0}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">Host Information</h4>
            <p className="text-sm text-muted-foreground">
              Hosted by: {station.host?.name || `${station.host?.firstName || 'Host'} ${station.host?.lastName || ''}`}
            </p>
          </div>

          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-6"
            onClick={handleBookNow}
            disabled={bookingLoading}
          >
            {bookingLoading ? 'Reserving slot...' : 'Instant Reserve (Next 1-Hour Slot)'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
