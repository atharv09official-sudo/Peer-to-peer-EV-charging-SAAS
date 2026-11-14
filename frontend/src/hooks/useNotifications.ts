import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/app/store';
import type {
  ApiResponse,
  Notification,
  NotificationEvent,
} from '@/types';

// ---------------------------------------------------------------------------
// useNotifications — GET /api/notifications + live Socket.IO listener
//
// Fetches the current list via REST and keeps it in sync by listening for
// `notification:new` events over the socket.
// ---------------------------------------------------------------------------
export function useNotifications() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const query = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Notification[]>>(
        '/api/notifications',
      );
      return data.data;
    },
    enabled: !!token,
  });

  // --- Socket listener — prepend incoming notifications to the cache ------
  useEffect(() => {
    if (!token) return;

    const socket = getSocket(token);
    if (!socket) return;

    const onNewNotification = (event: NotificationEvent) => {
      queryClient.setQueryData<Notification[]>(
        ['notifications'],
        (old = []) => [event.notification, ...old],
      );
    };

    socket.on('notification:new', onNewNotification);

    return () => {
      socket.off('notification:new', onNewNotification);
    };
  }, [token, queryClient]);

  return query;
}

// ---------------------------------------------------------------------------
// useMarkRead — PUT /api/notifications/:id/read
// ---------------------------------------------------------------------------
export function useMarkRead() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Notification>, Error, string>({
    mutationFn: async (id) => {
      const { data } = await api.put<ApiResponse<Notification>>(
        `/api/notifications/${id}/read`,
      );
      return data;
    },
    onSuccess: (_res, id) => {
      // Optimistically mark the notification as read in cache
      queryClient.setQueryData<Notification[]>(
        ['notifications'],
        (old = []) =>
          old.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
    },
  });
}

// ---------------------------------------------------------------------------
// useUnreadCount — derived count from the notifications query cache
// ---------------------------------------------------------------------------
export function useUnreadCount(): number {
  const { data: notifications } = useNotifications();

  return useMemo(() => {
    if (!notifications) return 0;
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);
}
