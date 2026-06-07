import { useState } from 'react';
import { Inbox, Check, CheckCheck, Clock } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import api from '../../../lib/api';
import type { InboxAlert } from './myTypes';

interface Props {
  alerts: InboxAlert[];
  tr: (en: string, fr: string) => string;
  onChanged?: () => void;
}

const severityBorder = (s: string) => {
  switch (s) {
    case 'CRITICAL': return 'border-danger-200 bg-danger-50/60 dark:border-danger-500/30 dark:bg-danger-500/10';
    case 'HIGH': return 'border-warning-200 bg-warning-50/60 dark:border-warning-500/30 dark:bg-warning-500/10';
    case 'MEDIUM': return 'border-yellow-200 bg-yellow-50/60 dark:border-yellow-500/30 dark:bg-yellow-500/10';
    default: return 'border-primary-200 bg-primary-50/60 dark:border-primary-500/30 dark:bg-primary-500/10';
  }
};
const severityBadge = (s: string) => (s === 'CRITICAL' ? 'badge-danger' : s === 'HIGH' || s === 'MEDIUM' ? 'badge-warning' : 'badge-info');

export default function AlertInbox({ alerts, tr, onChanged }: Props) {
  // Locally hide rows that were just acted on, for instant feedback.
  const [done, setDone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (id: string, action: 'acknowledge' | 'resolve') => {
    setBusy(id);
    try {
      await api.post(`/alerts/${id}/${action}`);
      setDone((prev) => new Set(prev).add(id));
      toast.success(action === 'acknowledge' ? tr('Acknowledged', 'Acquittée') : tr('Resolved', 'Résolue'));
      onChanged?.();
    } catch {
      toast.error(tr('Action failed', 'Échec de l’action'));
    } finally {
      setBusy(null);
    }
  };

  const visible = alerts.filter((a) => !done.has(a._id));

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Alert Inbox', 'Boîte d’alertes')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Open alerts — act without leaving the page', 'Alertes ouvertes — agir sans quitter la page')}
          </p>
        </div>
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-300">
          <Inbox className="h-5 w-5" />
          {visible.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white">
              {visible.length}
            </span>
          )}
        </div>
      </div>

      <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-50 text-success-500 dark:bg-success-500/10">
              <CheckCheck className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">{tr('Inbox zero 🎉', 'Boîte vide 🎉')}</p>
          </div>
        ) : (
          visible.map((a) => (
            <div key={a._id} className={clsx('rounded-xl border p-3', severityBorder(a.severity))}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">{a.patientName}</p>
                    {a.bedNumber && <span className="text-xs text-gray-400 dark:text-slate-500">· {tr('Bed', 'Lit')} {a.bedNumber}</span>}
                  </div>
                  <p className="mt-0.5 text-sm text-gray-600 dark:text-slate-300">{a.message}</p>
                  <div className="mt-1 flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(a.timestamp), { addSuffix: true })}
                    <span className="ml-1 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500 dark:bg-slate-800 dark:text-slate-400">{a.status}</span>
                  </div>
                </div>
                <span className={clsx('badge shrink-0 capitalize', severityBadge(a.severity))}>{a.severity}</span>
              </div>

              <div className="mt-2.5 flex gap-2">
                {a.status === 'PENDING' && (
                  <button
                    onClick={() => act(a._id, 'acknowledge')}
                    disabled={busy === a._id}
                    className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                  >
                    <Check className="h-3.5 w-3.5" /> {tr('Acknowledge', 'Acquitter')}
                  </button>
                )}
                <button
                  onClick={() => act(a._id, 'resolve')}
                  disabled={busy === a._id}
                  className="flex items-center gap-1 rounded-lg bg-success-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-success-700 disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> {tr('Resolve', 'Résoudre')}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
