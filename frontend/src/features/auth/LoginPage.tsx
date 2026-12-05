import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/app/store';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/reui/frame';
import { Alert, AlertTitle, AlertDescription } from '@/components/reui/alert';
import { Badge } from '@/components/reui/badge';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', {
        email: loginEmail,
        password: loginPassword,
      });
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken);
      navigate(user.role === 'host' ? '/host/dashboard' : '/stations');
    } catch (err: any) {
      setError(
        err.response?.data?.detail?.message ||
          err.response?.data?.error?.message ||
          'Invalid email or password'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const fillAndLoginDemo = (role: 'driver' | 'host') => {
    const demoEmail =
      role === 'driver' ? 'driver@chargeshare.com' : 'host@chargeshare.com';
    const demoPassword = 'password123';
    setEmail(demoEmail);
    setPassword(demoPassword);
    performLogin(demoEmail, demoPassword);
  };

  return (
    <div className="container flex min-h-[calc(100vh-8rem)] items-center justify-center py-10">
      <div className="w-full max-w-md space-y-4">
        <Frame>
          <FrameHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src="/assets/charging-electricity.gif"
                  alt="ChargeShare"
                  className="size-8 object-contain bg-transparent"
                />
                <FrameTitle className="text-base">
                  Sign in to <span className="font-brand text-xl tracking-wide">ChargeShare</span>
                </FrameTitle>
              </div>
              <Badge variant="outline" size="xs">
                SQLite Auth
              </Badge>
            </div>
            <FrameDescription>
              Access your EV bookings, live telemetry, or host charger studio
            </FrameDescription>
          </FrameHeader>

          <FramePanel className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>Authentication failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="driver@chargeshare.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="border-t border-border pt-3.5 space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => fillAndLoginDemo('driver')}
                >
                  Demo Driver
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => fillAndLoginDemo('host')}
                >
                  Demo Host
                </Button>
              </div>
            </div>
          </FramePanel>
        </Frame>

        <p className="text-center text-xs text-muted-foreground">
          New to ChargeShare?{' '}
          <Link
            to="/register"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};
