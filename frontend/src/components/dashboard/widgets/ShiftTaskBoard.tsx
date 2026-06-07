import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, Pill, HeartPulse, Check, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import api from '../../../lib/api';
import type { InboxAlert, VitalsOverdueRow } from './myTypes';

interface Props {
  medsDue: InboxAlert[];
  vitalsOverdue: VitalsOverdueRow[];
  tr: (en: string, fr: string) => string;
  onChanged?: () => void;
}

const fmtAge = (sec: number | null, tr: Props['tr']): string => {
  if (sec == null) return tr('never', 'jamais');
  const m = Math.round(sec / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

export default function ShiftTaskBoard({ medsDue, vitalsOverdue, tr, onChanged }: Props) {
  const navigate = useNavigate();
  const [doneMeds, setDoneMeds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const completeMed = async (id: string) => {
    setBusy(id);
    try {
      await api.post(`/alerts/${id}/resolve`);
      setDoneMeds((p) => new Set(p).add(id));
      toast.success(tr('Medication given', 'Médicament administré'));
      onChanged?.();
    } catch {
      toast.error(tr('Action failed', 'Échec de l’action'));
    } finally {
      setBusy(null);
    }
  };

  const meds = medsDue.filter((m) => !doneMeds.has(m._id));
  const totalTasks = meds.length + vitalsOverdue.length;

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Shift Task Board', 'Tâches du quart')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {totalTasks === 0 ? tr('All tasks done 🎉', 'Toutes les tâches faites 🎉') : tr(`${totalTasks} tasks pending`, `${totalTasks} tâches en attente`)}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <ListChecks className="h-5 w-5" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Medications due */}
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
            <Pill className="h-4 w-4 text-purple-500" />
            {tr('Medications due', 'Médicaments dus')}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-slate-800 dark:text-slate-400">{meds.length}</span>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {meds.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 py-5 text-center text-xs text-gray-400 dark:border-slate-700 dark:text-slate-500">
                {tr('No meds due', 'Aucun médicament dû')}
              </p>
            ) : (
              meds.map((m) => (
                <div key={m._id} className="flex items-center justify-between gap-2 rounded-lg border border-purple-200 bg-purple-50/50 p-2.5 dark:border-purple-500/30 dark:bg-purple-500/10">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">{m.patientName}</p>
                    <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                      {m.bedNumber && <>{tr('Bed', 'Lit')} {m.bedNumber} · </>}
                      {formatDistanceToNow(new Date(m.timestamp), { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    onClick={() => completeMed(m._id)}
                    disabled={busy === m._id}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-purple-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" /> {tr('Given', 'Donné')}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Vitals overdue */}
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
            <HeartPulse className="h-4 w-4 text-danger-500" />
            {tr('Vitals overdue', 'Signes vitaux en retard')}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-slate-800 dark:text-slate-400">{vitalsOverdue.length}</span>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {vitalsOverdue.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 py-5 text-center text-xs text-gray-400 dark:border-slate-700 dark:text-slate-500">
                {tr('All vitals current', 'Tous à jour')}
              </p>
            ) : (
              vitalsOverdue.map((v) => (
                <button
                  key={v.patientId}
                  onClick={() => navigate(`/patients/${v.patientId}`)}
                  className={clsx(
                    'flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors',
                    'border-danger-200 bg-danger-50/50 hover:bg-danger-50 dark:border-danger-500/30 dark:bg-danger-500/10'
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">{v.name}</p>
                    <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                      {v.bedNumber && <>{tr('Bed', 'Lit')} {v.bedNumber} · </>}
                      {tr('last', 'dernier')} {fmtAge(v.lastVitalAgeSec, tr)}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-danger-600 dark:text-danger-400">
                    {tr('Record', 'Saisir')} <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
