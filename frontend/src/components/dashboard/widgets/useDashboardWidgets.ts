import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import api from '../../../lib/api';
import type { DashboardWidgetsData, LiveVital } from './types';

const buildSocketUrl = (): string => {
  const fromEnv = (import.meta as any).env?.VITE_SOCKET_URL as string | undefined;
  if (fromEnv) return fromEnv;
  const baseUrl = (api.defaults.baseURL || '').replace(/\/$/, '');
  return baseUrl.replace(/\/api\/v\d+$/, '');
};

const REFRESH_MS = 15000;

interface VitalsFeedPayload {
  patientId: string | null;
  bedId: string | null;
  heartRate: number | null;
  spO2: number | null;
  temperature: number | null;
  timestamp: string;
}

/**
 * Fetches the dashboard widgets bundle, auto-refreshes it every 15s, and keeps a
 * live vitals ticker updated in real time via the global `vitals:feed` socket event.
 */
export function useDashboardWidgets() {
  const [data, setData] = useState<DashboardWidgetsData | null>(null);
  const [liveVitals, setLiveVitals] = useState<LiveVital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const nameByPatient = useRef<Map<string, string>>(new Map());

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/dashboard/widgets');
      const payload: DashboardWidgetsData = res.data.data;
      setData(payload);
      setLiveVitals(payload.liveVitals);
      setError(false);
      // Build a patientId -> name lookup so socket pushes (which lack names) resolve.
      const map = nameByPatient.current;
      payload.liveVitals.forEach((v) => v.patientId && map.set(v.patientId, v.name || ''));
      payload.riskLeaderboard.forEach((r) => map.set(r.patientId, r.name));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + periodic silent refresh.
  useEffect(() => {
    fetchData();
    const id = setInterval(() => fetchData(true), REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchData]);

  // Live vitals via global socket feed.
  useEffect(() => {
    const socket: Socket = io(buildSocketUrl(), {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onFeed = (p: VitalsFeedPayload) => {
      setLiveVitals((prev) => {
        const key = p.patientId || p.bedId || '';
        const name = (p.patientId && nameByPatient.current.get(p.patientId)) || undefined;
        const entry: LiveVital = {
          patientId: p.patientId,
          name,
          bedNumber: null,
          heartRate: p.heartRate,
          spO2: p.spO2,
          temperature: p.temperature,
          timestamp: p.timestamp,
        };
        const rest = prev.filter((v) => (v.patientId || v.bedNumber || '') !== key);
        return [entry, ...rest].slice(0, 16);
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('vitals:feed', onFeed);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('vitals:feed', onFeed);
      socket.disconnect();
    };
  }, []);

  return { data, liveVitals, loading, error, socketConnected, refresh: () => fetchData(true) };
}
