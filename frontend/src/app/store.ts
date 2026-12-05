import { create } from 'zustand';
import { User } from '../types';
import {
  AUTH_TOKEN_KEY,
  USER_DATA_KEY,
  THEME_STORAGE_KEY,
} from '../lib/constants';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  logout: () => void;
  clearAuth: () => void;
}

function readStoredUser(): User | null {
  try {
    const raw =
      localStorage.getItem(USER_DATA_KEY) || localStorage.getItem('cs_user');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function readStoredToken(): string | null {
  return (
    localStorage.getItem(AUTH_TOKEN_KEY) ||
    localStorage.getItem('cs_token') ||
    null
  );
}

export const useAuthStore = create<AuthState>((set) => ({
  user: readStoredUser(),
  token: readStoredToken(),
  setAuth: (user, token) => {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(user));
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.removeItem('cs_user');
    localStorage.removeItem('cs_token');
    set({ user, token });
  },
  updateUser: (user) => {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem(USER_DATA_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('cs_user');
    localStorage.removeItem('cs_token');
    set({ user: null, token: null });
  },
  clearAuth: () => {
    localStorage.removeItem(USER_DATA_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('cs_user');
    localStorage.removeItem('cs_token');
    set({ user: null, token: null });
  },
}));

type ThemeMode = 'light' | 'dark';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

function applyThemeClass(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

const initialTheme: ThemeMode = (() => {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  const resolved: ThemeMode = saved === 'dark' ? 'dark' : 'light';
  applyThemeClass(resolved);
  return resolved;
})();

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme,
  setTheme: (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyThemeClass(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_STORAGE_KEY, next);
    applyThemeClass(next);
    set({ theme: next });
  },
}));
