import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Zap,
  LogOut,
  Compass,
  Calendar,
  LayoutDashboard,
  Sun,
  Moon,
  Bell,
  Wallet,
  Menu,
  ChevronDown,
  CheckCheck,
} from 'lucide-react';
import { useAuthStore, useThemeStore } from '@/app/store';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/reui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  read: number;
  created_at: string;
}

export const Navbar: React.FC = () => {
  const { user, token, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }
    let mounted = true;
    api
      .get('/notifications/my')
      .then((res) => {
        if (mounted && Array.isArray(res.data?.data)) {
          setNotifications(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [token, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: 1 })));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/stations', label: 'Explore Chargers', icon: Compass, auth: false },
    { to: '/bookings', label: 'Bookings', icon: Calendar, auth: true },
    {
      to: user?.role === 'host' ? '/host/dashboard' : '/dashboard',
      label: user?.role === 'host' ? 'Host Studio' : 'Dashboard',
      icon: LayoutDashboard,
      auth: true,
    },
  ].filter((item) => !item.auth || Boolean(user));

  const initials = (user?.name || user?.firstName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="container grid h-14 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-3 xl:grid-cols-[1fr_auto_1fr]">
        {/* Left: Mobile Drawer + Logo */}
        <div className="flex items-center gap-2.5">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="md:hidden">
                <Menu className="size-4" />
                <span className="sr-only">Toggle navigation</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="gap-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Zap className="size-4" />
                </div>
                <span className="text-sm font-semibold tracking-tight">
                  ChargeShare
                </span>
              </div>
              <nav className="flex flex-col gap-1">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-muted text-foreground'
                          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                      )}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-xs">
              <Zap className="size-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              ChargeShare
            </span>
            <Badge variant="outline" size="xs" className="hidden sm:inline-flex font-mono">
              P2P Grid
            </Badge>
          </Link>
        </div>

        {/* Center: Desktop Nav */}
        <nav className="hidden md:flex items-center justify-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Utility Toolbar + User Menu */}
        <div className="flex items-center justify-end gap-1.5">
          {user && (
            <>
              <Link
                to={user.role === 'host' ? '/host/dashboard' : '/dashboard'}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
              >
                <Wallet className="size-3.5 text-success" />
                <span className="font-mono tabular-nums">
                  ₹{Number(user.walletBalance ?? 0).toFixed(0)}
                </span>
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" className="relative">
                    <Bell className="size-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 flex size-2 rounded-full bg-success" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-2">
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className="text-xs font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        <CheckCheck className="size-3" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <DropdownMenuSeparator />
                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground">
                      No notifications yet
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-1">
                      {notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            'rounded-md p-2 text-xs',
                            !n.read ? 'bg-muted/70' : 'opacity-75'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-foreground">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="size-1.5 rounded-full bg-success shrink-0" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
                            {n.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>

          <Separator orientation="vertical" className="mx-1 h-4" />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-2 pl-1.5 pr-2"
                >
                  <Avatar className="size-6">
                    <AvatarFallback className="text-[10px]">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline text-xs font-medium">
                    {user.firstName || user.name}
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        {user.name}
                      </span>
                      <Badge variant="success-light" size="xs">
                        {user.role}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {user.email}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    navigate(
                      user.role === 'host' ? '/host/dashboard' : '/dashboard'
                    )
                  }
                >
                  <LayoutDashboard className="size-3.5" />
                  <span>
                    {user.role === 'host' ? 'Host Studio' : 'Driver Dashboard'}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/bookings')}>
                  <Calendar className="size-3.5" />
                  <span>My Bookings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/stations')}>
                  <Compass className="size-3.5" />
                  <span>Find Chargers</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="size-3.5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/login')}
              >
                Sign in
              </Button>
              <Button size="sm" onClick={() => navigate('/register')}>
                Get started
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
