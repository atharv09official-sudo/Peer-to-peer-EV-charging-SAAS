import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import {
  Zap,
  MapPin,
  Search,
  Gauge,
  LayoutGrid,
  Map as MapIcon,
  Table as TableIcon,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Station } from '@/types';
import { CONNECTOR_TYPES, MAP_DEFAULT_CENTER } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/reui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import { Rating } from '@/components/reui/rating';

// Clean inline SVG marker icon so Leaflet works reliably in Vite builds
const stationMarkerIcon = L.divIcon({
  className: 'custom-ev-pin',
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#18181b;color:#fff;border:2px solid #10b981;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,0.28);">⚡</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export const StationsListPage: React.FC = () => {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [connector, setConnector] = useState('all');
  const [city, setCity] = useState('all');
  const [sort, setSort] = useState('rating');
  const [viewMode, setViewMode] = useState<'grid' | 'map' | 'table'>('grid');
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );
  const navigate = useNavigate();

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { sort };
      if (search.trim()) params.q = search.trim();
      if (connector !== 'all') params.connectorType = connector;
      if (city !== 'all') params.city = city;
      const res = await api.get('/stations', { params });
      setStations(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, connector, city, sort]);

  useEffect(() => {
    const timer = window.setTimeout(fetchStations, 180);
    return () => window.clearTimeout(timer);
  }, [fetchStations]);

  const resetFilters = () => {
    setSearch('');
    setConnector('all');
    setCity('all');
    setSort('rating');
  };

  const hasFilters =
    search !== '' || connector !== 'all' || city !== 'all' || sort !== 'rating';

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              EV Charging Stations
            </h1>
            <Badge variant="success-light" size="sm">
              {stations.length} Active
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Filter verified neighborhood and commercial chargers by connector,
            output, and city.
          </p>
        </div>

        <Tabs
          value={viewMode}
          onValueChange={(v) => setViewMode(v as 'grid' | 'map' | 'table')}
        >
          <TabsList>
            <TabsTrigger value="grid">
              <LayoutGrid className="size-3.5" />
              Grid
            </TabsTrigger>
            <TabsTrigger value="map">
              <MapIcon className="size-3.5" />
              Map View
            </TabsTrigger>
            <TabsTrigger value="table">
              <TableIcon className="size-3.5" />
              Table
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Filter Bar inside ReUI Frame */}
      <Frame>
        <FramePanel className="p-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search station, street, or city..."
                className="pl-8"
              />
            </div>

            <Select value={connector} onValueChange={setConnector}>
              <SelectTrigger>
                <SelectValue placeholder="Connector" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Connectors</SelectItem>
                {CONNECTOR_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={city} onValueChange={setCity}>
              <SelectTrigger>
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                <SelectItem value="Mumbai">Mumbai</SelectItem>
                <SelectItem value="Bengaluru">Bengaluru</SelectItem>
                <SelectItem value="New Delhi">New Delhi</SelectItem>
                <SelectItem value="Gurugram">Gurugram</SelectItem>
                <SelectItem value="Pune">Pune</SelectItem>
                <SelectItem value="Hyderabad">Hyderabad</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rating">Top Rated</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="power_desc">Fastest Power (kW)</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button variant="outline" size="default" onClick={resetFilters}>
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            )}
          </div>
        </FramePanel>
      </Frame>

      {/* Content Views */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Frame key={idx}>
              <FramePanel className="space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-9 w-full" />
              </FramePanel>
            </Frame>
          ))}
        </div>
      ) : stations.length === 0 ? (
        <Frame>
          <FramePanel className="py-14 text-center space-y-3">
            <Zap className="size-8 mx-auto text-muted-foreground" />
            <h3 className="text-sm font-semibold">No matching chargers found</h3>
            <p className="text-xs text-muted-foreground">
              Try clearing your search or expanding the city/connector filters.
            </p>
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          </FramePanel>
        </Frame>
      ) : (
        <Tabs value={viewMode} className="w-full">
          {/* Grid View */}
          <TabsContent value="grid" className="mt-0">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {stations.map((st) => {
                const stationId = st._id || st.id || '';
                return (
                  <Frame key={stationId}>
                    <FramePanel className="flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold text-foreground leading-snug">
                              {st.name}
                            </h3>
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="size-3 shrink-0" />
                              {st.location?.city || st.address},{' '}
                              {st.location?.state || 'India'}
                            </p>
                          </div>
                          <Badge
                            variant={
                              st.isOccupied ? 'warning-light' : 'success-light'
                            }
                            size="xs"
                          >
                            {st.isOccupied ? 'In Use' : 'Available'}
                          </Badge>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {st.description}
                        </p>

                        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-2.5 text-xs">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              Connector
                            </span>
                            <p className="font-medium text-foreground mt-0.5">
                              {st.connectorType}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              Output
                            </span>
                            <p className="font-mono font-medium tabular-nums text-foreground mt-0.5">
                              {st.powerOutputKW || st.powerOutput || 7.4} kW
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              Tariff
                            </span>
                            <p className="font-mono font-semibold tabular-nums text-success mt-0.5">
                              ₹{st.pricePerKWh}/kWh
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-3">
                        <Rating
                          rating={st.rating || 5}
                          size="sm"
                          showValue
                        />
                        <Button
                          size="xs"
                          onClick={() => navigate(`/stations/${stationId}`)}
                        >
                          Reserve
                          <ArrowRight className="size-3" />
                        </Button>
                      </div>
                    </FramePanel>
                  </Frame>
                );
              })}
            </div>
          </TabsContent>

          {/* Interactive Map + Split List View */}
          <TabsContent value="map" className="mt-0">
            <Frame>
              <FrameHeader>
                <FrameTitle>Interactive Network Map</FrameTitle>
                <FrameDescription>
                  Click any charger pin on the map to preview and reserve
                </FrameDescription>
              </FrameHeader>
              <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-[1.45fr_1fr]">
                <FramePanel className="p-0 h-[480px] overflow-hidden">
                  <MapContainer
                    center={MAP_DEFAULT_CENTER}
                    zoom={5}
                    scrollWheelZoom
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {stations.map((st) => {
                      const stationId = st._id || st.id || '';
                      const coords = st.location?.coordinates;
                      if (!coords || coords.length < 2) return null;
                      const [lng, lat] = coords;
                      return (
                        <Marker
                          key={stationId}
                          position={[lat, lng]}
                          icon={stationMarkerIcon}
                          eventHandlers={{
                            click: () => setSelectedStationId(stationId),
                          }}
                        >
                          <Popup>
                            <div className="space-y-1.5 min-w-[180px]">
                              <div className="font-semibold text-xs">
                                {st.name}
                              </div>
                              <div className="text-[11px] text-zinc-600">
                                {st.connectorType} •{' '}
                                {st.powerOutputKW || st.powerOutput} kW • ₹
                                {st.pricePerKWh}/kWh
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/stations/${stationId}`)
                                }
                                className="mt-1 w-full rounded bg-zinc-900 px-2 py-1 text-[11px] font-medium text-white"
                              >
                                View & Book
                              </button>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}
                  </MapContainer>
                </FramePanel>

                <FramePanel className="p-3 h-[480px] overflow-y-auto space-y-2">
                  {stations.map((st) => {
                    const stationId = st._id || st.id || '';
                    const isSelected = selectedStationId === stationId;
                    return (
                      <div
                        key={stationId}
                        onClick={() => setSelectedStationId(stationId)}
                        className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                          isSelected
                            ? 'border-primary bg-muted/60'
                            : 'border-border hover:bg-muted/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-semibold text-foreground">
                              {st.name}
                            </h4>
                            <p className="text-[11px] text-muted-foreground">
                              {st.location?.address}, {st.location?.city}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold text-success">
                            ₹{st.pricePerKWh}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>{st.connectorType}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              <Gauge className="size-3" />
                              {st.powerOutputKW || st.powerOutput} kW
                            </span>
                          </div>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/stations/${stationId}`);
                            }}
                          >
                            Book
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </FramePanel>
              </div>
            </Frame>
          </TabsContent>

          {/* Data Table View */}
          <TabsContent value="table" className="mt-0">
            <Frame>
              <FramePanel className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Station</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Connector</TableHead>
                      <TableHead>Output</TableHead>
                      <TableHead>Tariff</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stations.map((st) => {
                      const stationId = st._id || st.id || '';
                      return (
                        <TableRow key={stationId}>
                          <TableCell className="font-medium text-foreground">
                            <div>{st.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {st.location?.address}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {st.location?.city}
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
                          <TableCell>
                            <Rating
                              rating={st.rating || 5}
                              size="sm"
                              showValue
                            />
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                st.isOccupied ? 'warning-light' : 'success-light'
                              }
                              size="xs"
                            >
                              {st.isOccupied ? 'In Use' : 'Available'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="xs"
                              onClick={() => navigate(`/stations/${stationId}`)}
                            >
                              Book
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </FramePanel>
            </Frame>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};
