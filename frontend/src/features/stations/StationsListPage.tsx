import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Station } from '../../types';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Zap, MapPin, Star } from 'lucide-react';

export const StationsListPage: React.FC = () => {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStations = async () => {
      try {
        const res = await api.get('/stations');
        setStations(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStations();
  }, []);

  return (
    <div className="container max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">EV Charging Stations</h1>
          <p className="text-muted-foreground">Find and reserve a private EV charger nearby</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading stations...</div>
      ) : stations.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-lg">
          <Zap className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground">No charging stations found. Be the first to host one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stations.map((st) => {
            const stationId = st._id || st.id;
            return (
              <Card key={stationId} className="hover:shadow-md transition">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-semibold">{st.name}</CardTitle>
                    <span className="flex items-center text-xs font-semibold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-current mr-1" />
                      {st.rating || '5.0'}
                    </span>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 mr-1" />
                    {st.location?.city || st.address || 'Local City'}, {st.location?.state || 'India'}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-3 rounded-lg">
                    <div>
                      <span className="text-xs text-muted-foreground">Connector:</span>
                      <p className="font-medium">{st.connectorType}</p>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground">Power:</span>
                      <p className="font-medium">{st.powerOutputKW || st.powerOutput || 7.4} kW</p>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground">Price:</span>
                      <p className="font-medium text-emerald-500">₹{st.pricePerKWh}/kWh</p>
                    </div>
                  </div>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => navigate(`/stations/${stationId}`)}>
                    View Details & Book
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
