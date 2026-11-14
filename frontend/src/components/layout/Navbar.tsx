import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, LogOut, Compass, Calendar, LayoutDashboard } from 'lucide-react';
import { useAuthStore } from '../../app/store';
import { Button } from '../ui/button';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link to="/" className="flex items-center space-x-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-white">
            <Zap className="h-5 w-5 fill-current" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Charge<span className="text-emerald-500">Share</span>
          </span>
        </Link>

        <nav className="flex items-center space-x-6 text-sm font-medium">
          <Link to="/stations" className="flex items-center space-x-1.5 text-muted-foreground transition hover:text-foreground">
            <Compass className="h-4 w-4" />
            <span>Find Chargers</span>
          </Link>
          {user && (
            <>
              <Link to="/bookings" className="flex items-center space-x-1.5 text-muted-foreground transition hover:text-foreground">
                <Calendar className="h-4 w-4" />
                <span>Bookings</span>
              </Link>
              <Link to={user.role === 'host' ? '/host/dashboard' : '/dashboard'} className="flex items-center space-x-1.5 text-muted-foreground transition hover:text-foreground">
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center space-x-3">
              <span className="text-sm font-medium text-muted-foreground hidden sm:inline">
                {user.name || user.firstName || 'Driver'} ({user.role})
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="flex items-center space-x-1">
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => navigate('/register')}>
                Get Started
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
