import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/app/store';
import type {
  ApiResponse,
  ChargingSession,
  ChargingDataEvent,
  StartChargingInput,
} from '@/types';

// ---------------------------------------------------------------------------
// useChargingSession — real-time Socket.IO listener for a charging session
//
// Joins the socket room `charging:${sessionId}`, listens for `charging:data`
// events and computes derived values (elapsed time, totals, connection state).
// ---------------------------------------------------------------------------
export function useChargingSession(sessionId: string | undefined) {
  const token = useAuthStore((s) => s.token);

  const [session, setSession] = useState<ChargingSession | null>(null);
  const [currentPower, setCurrentPower] = useState<number>(0);
  const [totalEnergy, setTotalEnergy] = useState<number>(0);
  const [totalCost, setTotalCost] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState<number>(0); // seconds
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<string | null>(null);

  // --- Fetch the initial session state via REST --------------------------
  const { data: initialSession } = useQuery<ChargingSession>({
    queryKey: ['chargingSession', sessionId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ChargingSession>>(
        `/api/charging/${sessionId}`,
      );
      return data.data;
    },
    enabled: !!sessionId,
  });

  // Seed local state from the REST response
  useEffect(() => {
    if (initialSession) {
      setSession(initialSession);
      setCurrentPower(initialSession.currentPower);
      setTotalEnergy(initialSession.energyConsumed);
      setTotalCost(initialSession.cost);
      startTimeRef.current = initialSession.startTime;
    }
  }, [initialSession]);

  // --- Elapsed-time ticker -----------------------------------------------
  useEffect(() => {
    if (!startTimeRef.current) return;

    const tick = () => {
      const start = new Date(startTimeRef.current!).getTime();
      setElapsedTime(Math.floor((Date.now() - start) / 1000));
    };

    tick();
    timerRef.current = setInterval(tick, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [session?.startTime]);

  // --- Socket.IO connection & listeners ----------------------------------
  useEffect(() => {
    if (!sessionId || !token) return;

    const socket = getSocket(token);
    if (!socket) return;

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    const onChargingData = (event: ChargingDataEvent) => {
      if (event.sessionId !== sessionId) return;
      setCurrentPower(event.power);
      setTotalEnergy(event.energy);
      setTotalCost(event.cost);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('charging:data', onChargingData);

    // join the session room
    socket.emit('charging:join', { sessionId });

    if (socket.connected) setIsConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('charging:data', onChargingData);
      socket.emit('charging:leave', { sessionId });
    };
  }, [sessionId, token]);

  return { session, currentPower, totalEnergy, totalCost, elapsedTime, isConnected };
}

// ---------------------------------------------------------------------------
// useStartCharging — POST /api/charging/start
// ---------------------------------------------------------------------------
export function useStartCharging() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ChargingSession>, Error, StartChargingInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<ApiResponse<ChargingSession>>(
        '/api/charging/start',
        input,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['chargingHistory'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useStopCharging — POST /api/charging/:id/stop
// ---------------------------------------------------------------------------
export function useStopCharging() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ChargingSession>, Error, string>({
    mutationFn: async (id) => {
      const { data } = await api.post<ApiResponse<ChargingSession>>(
        `/api/charging/${id}/stop`,
      );
      return data;
    },
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: ['chargingSession', id] });
      queryClient.invalidateQueries({ queryKey: ['chargingHistory'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

// ---------------------------------------------------------------------------
// usePauseCharging — POST /api/charging/:id/pause
// ---------------------------------------------------------------------------
export function usePauseCharging() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<ChargingSession>, Error, string>({
    mutationFn: async (id) => {
      const { data } = await api.post<ApiResponse<ChargingSession>>(
        `/api/charging/${id}/pause`,
      );
      return data;
    },
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: ['chargingSession', id] });
    },
  });
}

// ---------------------------------------------------------------------------
// useChargingHistory — GET /api/charging/history
// ---------------------------------------------------------------------------
export function useChargingHistory() {
  return useQuery<ChargingSession[]>({
    queryKey: ['chargingHistory'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ChargingSession[]>>(
        '/api/charging/history',
      );
      return data.data;
    },
  });
}
