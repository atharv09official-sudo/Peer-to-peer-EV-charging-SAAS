import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { api } from '../../lib/api';
import { Zap, DollarSign, PlusCircle } from 'lucide-react';

export const HostDashboard: React.FC = () => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [connectorType, setConnectorType] = useState('Type 2');
  const [powerOutputKW, setPowerOutputKW] = useState('7.4');
  const [pricePerKWh, setPricePerKWh] = useState('15');
  const [loading, setLoading] = useState(false);

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/stations', {
        name,
        description: `Home charger hosted with ${powerOutputKW}kW output.`,
        location: {
          coordinates: [72.8777, 19.0760], // Mumbai default
          address,
          city,
          state,
          zipCode,
          country: 'India',
        },
        connectorType,
        powerOutputKW: parseFloat(powerOutputKW),
        pricePerKWh: parseFloat(pricePerKWh),
      });
      alert('Station listed successfully!');
      setShowAdd(false);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to list station');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Host Dashboard</h1>
          <p className="text-muted-foreground">Manage your chargers and view earnings</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <PlusCircle className="h-4 w-4 mr-2" />
          {showAdd ? 'Cancel' : 'List New Charger'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹0.00</div>
            <p className="text-xs text-muted-foreground mt-1">Earnings from EV drivers charging at your station</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Charger Health</CardTitle>
            <Zap className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Online</div>
            <p className="text-xs text-muted-foreground mt-1">Connected via MQTT</p>
          </CardContent>
        </Card>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>List a New EV Charging Station</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddStation} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Station Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="My Home EV Charger" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Street Address</label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">City</label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">State</label>
                  <Input value={state} onChange={(e) => setState(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Zip Code</label>
                  <Input value={zipCode} onChange={(e) => setZipCode(e.target.value)} required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Connector Type</label>
                  <Input value={connectorType} onChange={(e) => setConnectorType(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Power (kW)</label>
                  <Input type="number" step="0.1" value={powerOutputKW} onChange={(e) => setPowerOutputKW(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Price per kWh (₹)</label>
                  <Input type="number" step="0.5" value={pricePerKWh} onChange={(e) => setPricePerKWh(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled={loading}>
                {loading ? 'Submitting...' : 'Save Station'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
