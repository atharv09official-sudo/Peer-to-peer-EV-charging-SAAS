import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Badge } from '@/components/reui/badge';

export const Footer: React.FC = () => {
  const [healthy, setHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .get('/health')
      .then(() => setHealthy(true))
      .catch(() => setHealthy(false));
  }, []);

  return (
    <footer className="border-t border-border bg-background py-7 text-xs text-muted-foreground">
      <div className="container flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/charging-electricity.gif"
            alt="ChargeShare"
            className="size-6 rounded object-contain bg-muted/40 p-0.5 border border-border"
          />
          <span className="font-display font-semibold tracking-tight text-foreground">
            ChargeShare
          </span>
          <span className="text-border">•</span>
          <span>Peer-to-Peer EV Charging Platform</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link to="/stations" className="hover:text-foreground transition-colors">
            Explore Grid
          </Link>
          <Link to="/register" className="hover:text-foreground transition-colors">
            Host a Charger
          </Link>
          <Badge
            variant={
              healthy === false
                ? 'destructive-light'
                : healthy === true
                ? 'success-light'
                : 'outline'
            }
            size="sm"
            radius="full"
          >
            <span
              className={`size-1.5 rounded-full ${
                healthy === false
                  ? 'bg-destructive'
                  : healthy === true
                  ? 'bg-success'
                  : 'bg-muted-foreground'
              }`}
            />
            {healthy === false
              ? 'Backend Offline'
              : healthy === true
              ? 'SQLite + Telemetry Online'
              : 'Connecting...'}
          </Badge>
        </div>
      </div>
    </footer>
  );
};
