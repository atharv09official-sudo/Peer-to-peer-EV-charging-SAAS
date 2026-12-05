import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Frame, FramePanel } from '@/components/reui/frame';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container flex min-h-[65vh] items-center justify-center py-12">
      <Frame className="max-w-md w-full">
        <FramePanel className="py-10 text-center space-y-4">
          <p className="text-xs font-mono text-muted-foreground">
            404 • Route Not Found
          </p>
          <img
            src="/assets/charging-electricity.gif"
            alt="ChargeShare"
            className="mx-auto size-12 rounded-lg border border-border bg-muted/40 p-1 object-contain"
          />
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">Page unavailable</h1>
            <p className="text-xs text-muted-foreground">
              The ChargeShare page you requested does not exist or has moved.
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="size-3.5" />
            Return Home
          </Button>
        </FramePanel>
      </Frame>
    </div>
  );
};
