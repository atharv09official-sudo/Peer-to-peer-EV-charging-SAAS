import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Booking } from '../../types';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Calendar, Clock, Zap } from 'lucide-react';

export const BookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await api.get('/bookings/my');
        setBookings(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleStartCharging = async (bookingId: string) => {
    try {
      const res = await api.post('/charging/start', { bookingId });
      navigate(`/charging/${res.data.data._id}`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to start session');
    }
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight mb-6">My Bookings</h1>

      {loading ? (
        <div className="text-center py-12">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-lg">
          <Calendar className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground">You don't have any bookings yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const bookingId = b._id || b.id || '';
            const stationName = typeof b.station === 'object' && b.station ? b.station.name : 'EV Charger';
            return (
              <Card key={bookingId}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg">{stationName}</CardTitle>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      b.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-500' :
                      b.status === 'active' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {b.status.toUpperCase()}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="text-sm space-y-1">
                      <p className="flex items-center text-muted-foreground">
                        <Clock className="h-4 w-4 mr-1 text-emerald-500" />
                        {new Date(b.startTime).toLocaleString()} - {new Date(b.endTime).toLocaleTimeString()}
                      </p>
                      <p className="font-medium">Total: ₹{b.pricing?.total || b.estimatedCost || 150}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={() => handleStartCharging(bookingId)}
                      >
                        <Zap className="h-4 w-4 mr-1" />
                        Start Charging
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
