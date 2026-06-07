import { useEffect, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../../lib/api';
import clsx from 'clsx';
import { useLanguageStore } from '../../store/languageStore';

interface Alert {
  id: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  patient: {
    firstName: string;
    lastName: string;
    bed?: {
      bedNumber: string;
      room: {
        roomNumber: string;
        floor: {
          floorNumber: number;
        };
      };
    };
  };
}

export default function RecentAlerts() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/dashboard/recent-alerts?limit=5');
      setAlerts(response.data.data.alerts);
    } catch (error) {
      console.error('Failed to fetch alerts');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'border-danger-200 bg-danger-50/60 dark:border-danger-500/30 dark:bg-danger-500/10';
      case 'HIGH':
        return 'border-warning-200 bg-warning-50/60 dark:border-warning-500/30 dark:bg-warning-500/10';
      case 'MEDIUM':
        return 'border-yellow-200 bg-yellow-50/60 dark:border-yellow-500/30 dark:bg-yellow-500/10';
      default:
        return 'border-primary-200 bg-primary-50/60 dark:border-primary-500/30 dark:bg-primary-500/10';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'badge-danger';
      case 'HIGH':
        return 'badge-warning';
      case 'MEDIUM':
        return 'badge-warning';
      default:
        return 'badge-info';
    }
  };

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title">{tr('Recent Alerts', 'Alertes recentes')}</h2>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-slate-800">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">{tr('No active alerts', 'Aucune alerte active')}</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={clsx('rounded-xl border p-4', getSeverityColor(alert.severity))}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-slate-100">
                    {alert.patient.firstName} {alert.patient.lastName}
                  </p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">{alert.message}</p>
                  {alert.patient.bed && (
                    <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                      {tr('Floor', 'Etage')} {alert.patient.bed.room.floor.floorNumber} • {tr('Room', 'Salle')}{' '}
                      {alert.patient.bed.room.roomNumber} • Bed{' '}
                      {tr('Bed', 'Lit')}{' '}
                      {alert.patient.bed.bedNumber}
                    </p>
                  )}
                </div>
                <span className={clsx('badge capitalize', getSeverityBadge(alert.severity))}>{alert.severity}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
                <Clock className="h-3 w-3" />
                {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
