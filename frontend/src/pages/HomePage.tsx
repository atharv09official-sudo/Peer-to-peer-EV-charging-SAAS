import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, ShieldCheck, Clock, MapPin, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full py-20 md:py-28 px-4 text-center bg-gradient-to-b from-background via-card/40 to-background border-b border-border/30">
        <div className="container max-w-4xl mx-auto flex flex-col items-center space-y-6">
          <div className="inline-flex items-center space-x-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-400">
            <Zap className="h-3.5 w-3.5" />
            <span>Decentralized EV Charging Network</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
            Share Your Charger. <br />
            <span className="text-emerald-500">Power The Future.</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl">
            ChargeShare connects private EV charger owners with EV drivers. Find verified neighborhood chargers, reserve charging slots, monitor power live with IoT, and pay seamlessly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium" onClick={() => navigate('/stations')}>
              <span>Find Nearby Chargers</span>
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/register')}>
              Host Your Charger
            </Button>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="w-full py-16 px-4 bg-background">
        <div className="container max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-xl border border-border/50 bg-card hover:border-emerald-500/30 transition shadow-sm">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Find Nearby Chargers</h3>
            <p className="text-sm text-muted-foreground">
              Discover verified home and workplace EV chargers in your area with live connector compatibility and transparent pricing.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-border/50 bg-card hover:border-emerald-500/30 transition shadow-sm">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Guaranteed Booking</h3>
            <p className="text-sm text-muted-foreground">
              Book dedicated time slots in advance so you never wait in line or arrive at an occupied public station.
            </p>
          </div>

          <div className="p-6 rounded-xl border border-border/50 bg-card hover:border-emerald-500/30 transition shadow-sm">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Real-time IoT Telemetry</h3>
            <p className="text-sm text-muted-foreground">
              Live power kW draw, energy kWh consumed, and automated cost calculation powered by ESP32 smart hardware.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
