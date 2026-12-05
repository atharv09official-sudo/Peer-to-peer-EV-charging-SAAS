import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useAuthStore } from '@/app/store';
import { api } from '@/lib/api';

export const Layout: React.FC = () => {
  const { token, updateUser } = useAuthStore();

  useEffect(() => {
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => {
        if (res.data?.data) {
          updateUser(res.data.data);
        }
      })
      .catch(() => {
        // Ignore stale token
      });
  }, [token, updateUser]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};
