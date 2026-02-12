import { create } from 'zustand';
import { api, User } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  loadFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  refreshToken: null,
  isLoading: true,

  login: async (email, password) => {
    const result = await api.login({ email, password });
    api.setToken(result.accessToken);
    localStorage.setItem('token', result.accessToken);
    localStorage.setItem('refreshToken', result.refreshToken);
    connectSocket(result.accessToken);
    set({ user: result.user, token: result.accessToken, refreshToken: result.refreshToken });
  },

  register: async (username, email, password) => {
    const result = await api.register({ username, email, password });
    api.setToken(result.accessToken);
    localStorage.setItem('token', result.accessToken);
    localStorage.setItem('refreshToken', result.refreshToken);
    connectSocket(result.accessToken);
    set({ user: result.user, token: result.accessToken, refreshToken: result.refreshToken });
  },

  logout: () => {
    api.setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    disconnectSocket();
    set({ user: null, token: null, refreshToken: null });
  },

  loadFromStorage: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isLoading: false });
      return;
    }

    api.setToken(token);
    try {
      const user = await api.getMe();
      connectSocket(token);
      set({ user, token, refreshToken: localStorage.getItem('refreshToken'), isLoading: false });
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      set({ isLoading: false });
    }
  },
}));
