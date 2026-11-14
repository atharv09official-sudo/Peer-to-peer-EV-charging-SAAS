import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type {
  ApiResponse,
  PaginatedResponse,
  Station,
  StationSearchParams,
  CreateStationInput,
  UpdateStationInput,
  Review,
  CreateReviewInput,
} from '@/types';

// ---------------------------------------------------------------------------
// useStations — GET /api/stations (optional search / filter params)
// ---------------------------------------------------------------------------
export function useStations(params?: StationSearchParams) {
  return useQuery<Station[]>({
    queryKey: ['stations', params],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Station[]>>(
        '/api/stations',
        { params },
      );
      return data.data;
    },
  });
}

// ---------------------------------------------------------------------------
// useStation — GET /api/stations/:id
// ---------------------------------------------------------------------------
export function useStation(id: string | undefined) {
  return useQuery<Station>({
    queryKey: ['station', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Station>>(
        `/api/stations/${id}`,
      );
      return data.data;
    },
    enabled: !!id,
  });
}

// ---------------------------------------------------------------------------
// useNearbyStations — GET /api/stations?lat=&lng=&radius=
// ---------------------------------------------------------------------------
export function useNearbyStations(
  lat: number | undefined,
  lng: number | undefined,
  radius: number = 10,
) {
  return useQuery<Station[]>({
    queryKey: ['stations', 'nearby', lat, lng, radius],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Station[]>>(
        '/api/stations',
        { params: { lat, lng, radius } },
      );
      return data.data;
    },
    enabled: lat !== undefined && lng !== undefined,
  });
}

// ---------------------------------------------------------------------------
// useCreateStation — POST /api/stations
// ---------------------------------------------------------------------------
export function useCreateStation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<Station>, Error, CreateStationInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<ApiResponse<Station>>(
        '/api/stations',
        input,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      queryClient.invalidateQueries({ queryKey: ['myStations'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useUpdateStation — PUT /api/stations/:id
// ---------------------------------------------------------------------------
export function useUpdateStation() {
  const queryClient = useQueryClient();

  return useMutation<
    ApiResponse<Station>,
    Error,
    { id: string; input: UpdateStationInput }
  >({
    mutationFn: async ({ id, input }) => {
      const { data } = await api.put<ApiResponse<Station>>(
        `/api/stations/${id}`,
        input,
      );
      return data;
    },
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      queryClient.invalidateQueries({ queryKey: ['station', id] });
      queryClient.invalidateQueries({ queryKey: ['myStations'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useDeleteStation — DELETE /api/stations/:id
// ---------------------------------------------------------------------------
export function useDeleteStation() {
  const queryClient = useQueryClient();

  return useMutation<ApiResponse<null>, Error, string>({
    mutationFn: async (id) => {
      const { data } = await api.delete<ApiResponse<null>>(
        `/api/stations/${id}`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      queryClient.invalidateQueries({ queryKey: ['myStations'] });
    },
  });
}

// ---------------------------------------------------------------------------
// useMyStations — GET /api/stations/my/stations  (host's own stations)
// ---------------------------------------------------------------------------
export function useMyStations() {
  return useQuery<Station[]>({
    queryKey: ['myStations'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Station[]>>(
        '/api/stations/my/stations',
      );
      return data.data;
    },
  });
}

// ---------------------------------------------------------------------------
// useStationReviews — GET /api/stations/:id/reviews
// ---------------------------------------------------------------------------
export function useStationReviews(stationId: string | undefined) {
  return useQuery<Review[]>({
    queryKey: ['stationReviews', stationId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Review[]>>(
        `/api/stations/${stationId}/reviews`,
      );
      return data.data;
    },
    enabled: !!stationId,
  });
}

// ---------------------------------------------------------------------------
// useCreateReview — POST /api/stations/:id/reviews
// ---------------------------------------------------------------------------
export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation<
    ApiResponse<Review>,
    Error,
    { stationId: string; input: CreateReviewInput }
  >({
    mutationFn: async ({ stationId, input }) => {
      const { data } = await api.post<ApiResponse<Review>>(
        `/api/stations/${stationId}/reviews`,
        input,
      );
      return data;
    },
    onSuccess: (_res, { stationId }) => {
      queryClient.invalidateQueries({
        queryKey: ['stationReviews', stationId],
      });
      queryClient.invalidateQueries({ queryKey: ['station', stationId] });
      queryClient.invalidateQueries({ queryKey: ['stations'] });
    },
  });
}
