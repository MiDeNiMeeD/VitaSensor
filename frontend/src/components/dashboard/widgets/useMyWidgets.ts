import { useCallback, useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/authStore';
import type { MyWidgetsData } from './myTypes';

const buildSocketUrl = (): string => {
  const fromEnv = (import.meta as any).env?.VITE_SOCKET_URL as string | undefined;
  if (fromEnv) return fromEnv;
  const baseUrl = (api.defaults.baseURL || '').replace(/\/$/, '');
  return baseUrl.replace(/\/api\/v\d+$/, '');
};

const REFRESH_MS = 20000;

/**
 * Fetches the scoped doctor/nurse widgets bundle, auto-refreshes every 20s, and
 * re-fetches immediately when a new alert lands for this user (socket).
 */
export function useMyWidgets() {
  const userId = useAuthStore((s) => s.user?.id);
  const [data, setData] = useState<MyWidgetsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/dashboard/my-widgets');
      setData(res.data.data);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const id = setInterval(() => fetchData(true), REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchData]);

  // Live refresh when a new alert arrives for this user.
  useEffect(() => {
    if (!userId) return;
    const socket: Socket = io(buildSocketUrl(), { transports: ['websocket', 'polling'], withCredentials: true });
    const subscribe = () => socket.emit('subscribe-user', userId);
    const onAlert = () => fetchData(true);
    socket.on('connect', subscribe);
    socket.on('alert:created', onAlert);
    return () => {
      socket.emit('unsubscribe-user', userId);
      socket.off('connect', subscribe);
      socket.off('alert:created', onAlert);
      socket.disconnect();
    };
  }, [userId, fetchData]);

  return { data, loading, error, refresh: () => fetchData(true) };
}
