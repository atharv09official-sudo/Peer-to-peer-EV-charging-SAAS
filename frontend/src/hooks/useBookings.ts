import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type {
  ApiResponse,
  Booking,
  CreateBookingInput,
} from '@/types';

// ---------------------------------------------------------------------------
// useBookings — GET /api/bookings  (current user's bookings)
// ---------------------------------------------------------------------------
export function useBookings() {
  return useQuery<Booking[]>({
    queryKey: ['bookings'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Booking[]>>('/api/bookings');
      return data.data;
    },
  });
}

// ---------------------------------------------------------------------------
// useBooking — GET /api/bookings/:id
// ---------------------------------------------------------------------------
export function useBooking(id: string | undefined) {
  return useQuery<Booking>({
    queryKey: ['booking', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Booking>>(
        `/api/bookings/${id}`,
      );
      return data.data;
    },
    enabled: !!id,
  });
}

// ---------------------------------------------------------------------------
// useCreateBooking — POST /api/bookings
// ---------------------------------------------------------------------------
export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Booking>, Error, CreateBookingInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<ApiResponse<Booking>>(
        '/api/bookings',
        input,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['hostBookings'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useCancelBooking — PUT /api/bookings/:id/cancel
// ---------------------------------------------------------------------------
export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Booking>, Error, string>({
    mutationFn: async (id) => {
      const { data } = await api.put<ApiResponse<Booking>>(
        `/api/bookings/${id}/cancel`,
      );
      return data;
    },
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['hostBookings'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useHostBookings — GET /api/bookings/host/all  (host sees all bookings for
//                   their stations)
// ---------------------------------------------------------------------------
export function useHostBookings() {
  return useQuery<Booking[]>({
    queryKey: ['hostBookings'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Booking[]>>(
        '/api/bookings/host/all',
      );
      return data.data;
    },
  });
}
