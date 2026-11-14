import React from 'react';
import { Zap } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border/40 bg-card/50 text-muted-foreground py-8">
      <div className="container max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Zap className="h-5 w-5 text-emerald-500" />
          <span className="font-semibold text-foreground">ChargeShare</span>
          <span>© {new Date().getFullYear()} All rights reserved.</span>
        </div>
        <p className="text-sm">Powering peer-to-peer sustainable EV mobility.</p>
      </div>
    </footer>
  );
};
