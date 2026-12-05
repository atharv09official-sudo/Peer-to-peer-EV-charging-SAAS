import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Providers } from './app/providers';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { useAuthStore } from './app/store';
import { Skeleton } from './components/ui/skeleton';

const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./features/auth/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  }))
);
const StationsListPage = lazy(() =>
  import('./features/stations/StationsListPage').then((m) => ({
    default: m.StationsListPage,
  }))
);
const StationDetailPage = lazy(() =>
  import('./features/stations/StationDetailPage').then((m) => ({
    default: m.StationDetailPage,
  }))
);
const BookingsPage = lazy(() =>
  import('./features/bookings/BookingsPage').then((m) => ({
    default: m.BookingsPage,
  }))
);
const ChargingSessionPage = lazy(() =>
  import('./features/charging/ChargingSessionPage').then((m) => ({
    default: m.ChargingSessionPage,
  }))
);
const DriverDashboard = lazy(() =>
  import('./features/dashboard/DriverDashboard').then((m) => ({
    default: m.DriverDashboard,
  }))
);
const HostDashboard = lazy(() =>
  import('./features/dashboard/HostDashboard').then((m) => ({
    default: m.HostDashboard,
  }))
);

const RouteFallback: React.FC = () => (
  <div className="container max-w-6xl py-10 space-y-4">
    <Skeleton className="h-8 w-56" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <Providers>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="stations" element={<StationsListPage />} />
              <Route path="stations/:id" element={<StationDetailPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />

              {/* Protected Routes */}
              <Route
                path="bookings"
                element={
                  <ProtectedRoute>
                    <BookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="charging/:sessionId"
                element={
                  <ProtectedRoute>
                    <ChargingSessionPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute>
                    <DriverDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="host/dashboard"
                element={
                  <ProtectedRoute>
                    <HostDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </Providers>
  );
};

export default App;
