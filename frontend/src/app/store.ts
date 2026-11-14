import { create } from 'zustand';
import { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('cs_user') || 'null'),
  token: localStorage.getItem('cs_token') || null,
  setAuth: (user, token) => {
    localStorage.setItem('cs_user', JSON.stringify(user));
    localStorage.setItem('cs_token', token);
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem('cs_user');
    localStorage.removeItem('cs_token');
    set({ user: null, token: null });
  },
  clearAuth: () => {
    localStorage.removeItem('cs_user');
    localStorage.removeItem('cs_token');
    set({ user: null, token: null });
  },
}));
