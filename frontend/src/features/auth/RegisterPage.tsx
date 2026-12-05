import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, Car, PlugZap } from 'lucide-react';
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
import { cn } from '@/lib/utils';

export const RegisterPage: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'driver' | 'host'>('driver');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/register', {
        firstName,
        lastName,
        email,
        password,
        phone,
        role,
      });
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken);
      navigate(role === 'host' ? '/host/dashboard' : '/stations');
    } catch (err: any) {
      setError(
        err.response?.data?.detail?.message ||
          err.response?.data?.error?.message ||
          'Registration failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex min-h-[calc(100vh-8rem)] items-center justify-center py-10">
      <div className="w-full max-w-lg space-y-4">
        <Frame>
          <FrameHeader>
            <div className="flex items-center gap-2">
              <img
                src="/assets/charging-electricity.gif"
                alt="ChargeShare"
                className="size-8 object-contain bg-transparent"
              />
              <FrameTitle className="text-base">
                Create your <span className="font-brand text-xl tracking-wide">ChargeShare</span> account
              </FrameTitle>
            </div>
            <FrameDescription>
              Start with ₹1,000 demo wallet credits to book or host EV chargers
            </FrameDescription>
          </FrameHeader>

          <FramePanel className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>Could not create account</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">First name</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Aarav"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Mehta"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Account Role</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('driver')}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                      role === 'driver'
                        ? 'border-primary bg-muted/60'
                        : 'border-border hover:bg-muted/30'
                    )}
                  >
                    <Car className="size-4 text-foreground" />
                    <span className="text-xs font-semibold">EV Driver</span>
                    <span className="text-[11px] text-muted-foreground">
                      Book & charge at nearby stations
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('host')}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                      role === 'host'
                        ? 'border-primary bg-muted/60'
                        : 'border-border hover:bg-muted/30'
                    )}
                  >
                    <PlugZap className="size-4 text-foreground" />
                    <span className="text-xs font-semibold">Charger Host</span>
                    <span className="text-[11px] text-muted-foreground">
                      List chargers & earn per kWh
                    </span>
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating account...' : 'Create account'}
              </Button>
            </form>
          </FramePanel>
        </Frame>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
