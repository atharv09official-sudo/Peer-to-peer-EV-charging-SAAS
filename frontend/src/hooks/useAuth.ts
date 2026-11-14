import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { useAuthStore } from '@/app/store';
import type {
  ApiResponse,
  AuthResponse,
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  User,
} from '@/types';

// ---------------------------------------------------------------------------
// useLogin — POST /api/auth/login
// On success: persist token + user in Zustand store and localStorage
// ---------------------------------------------------------------------------
export function useLogin() {
  const queryClient = useQueryClient();
  const { setAuth } = useAuthStore();

  return useMutation<ApiResponse<AuthResponse>, Error, LoginInput>({
    mutationFn: async (credentials) => {
      const { data } = await api.post<ApiResponse<AuthResponse>>(
        '/api/auth/login',
        credentials,
      );
      return data;
    },
    onSuccess: (res) => {
      const { user, token } = res.data;
      localStorage.setItem('token', token);
      setAuth(user, token);
      queryClient.setQueryData(['currentUser'], user);
    },
  });
}

// ---------------------------------------------------------------------------
// useRegister — POST /api/auth/register
// On success: persist token + user exactly like login
// ---------------------------------------------------------------------------
export function useRegister() {
  const queryClient = useQueryClient();
  const { setAuth } = useAuthStore();

  return useMutation<ApiResponse<AuthResponse>, Error, RegisterInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<ApiResponse<AuthResponse>>(
        '/api/auth/register',
        input,
      );
      return data;
    },
    onSuccess: (res) => {
      const { user, token } = res.data;
      localStorage.setItem('token', token);
      setAuth(user, token);
      queryClient.setQueryData(['currentUser'], user);
    },
  });
}

// ---------------------------------------------------------------------------
// useLogout — clears all auth state and redirects to /
// ---------------------------------------------------------------------------
export function useLogout() {
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem('token');
    clearAuth();
    queryClient.removeQueries({ queryKey: ['currentUser'] });
    queryClient.clear();
    navigate('/');
  };

  return logout;
}

// ---------------------------------------------------------------------------
// useCurrentUser — GET /api/auth/me  (enabled only when a token exists)
// ---------------------------------------------------------------------------
export function useCurrentUser() {
  const token = useAuthStore((s) => s.token);
  const { setAuth } = useAuthStore();

  return useQuery<User>({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>('/api/auth/me');
      return data.data;
    },
    enabled: !!token,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
    onSuccess: (user: User) => {
      // keep Zustand in sync whenever the server responds
      setAuth(user, token!);
    },
  } as any);
}

// ---------------------------------------------------------------------------
// useForgotPassword — POST /api/auth/forgot-password
// ---------------------------------------------------------------------------
export function useForgotPassword() {
  return useMutation<ApiResponse<null>, Error, ForgotPasswordInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<ApiResponse<null>>(
        '/api/auth/forgot-password',
        input,
      );
      return data;
    },
  });
}
