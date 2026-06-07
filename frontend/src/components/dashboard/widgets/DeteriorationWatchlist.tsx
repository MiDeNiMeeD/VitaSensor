import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, TimerReset, ArrowDownRight } from 'lucide-react';
import clsx from 'clsx';
import type { DeteriorationRow } from './types';

interface Props {
  rows: DeteriorationRow[];
  tr: (en: string, fr: string) => string;
}

const fmtCountdown = (seconds: number): string => {
  if (seconds <= 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function DeteriorationWatchlist({ rows, tr }: Props) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());

  // Tick every second so the countdowns update live.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Deterioration Watchlist', 'Liste de surveillance')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Predicted SpO₂ drop · LSTM 30-min forecast', 'Baisse SpO₂ prédite · prévision LSTM 30 min')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300">
          <Activity className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-2">
        {rows.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">
            {tr('No deterioration predicted 🎉', 'Aucune détérioration prévue 🎉')}
          </p>
        )}
        {rows.map((r) => {
          const remaining = Math.round((new Date(r.predictedAt).getTime() + r.horizonMinutes * 60000 - now) / 1000);
          const overdue = remaining <= 0;
          const severe = r.predictedSpO2 < 90;
          return (
            <button
              key={r.patientId}
              onClick={() => navigate(`/patients/${r.patientId}`)}
              className={clsx(
                'flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors',
                severe
                  ? 'border-danger-200 bg-danger-50/60 hover:bg-danger-50 dark:border-danger-500/30 dark:bg-danger-500/10'
                  : 'border-orange-200 bg-orange-50/50 hover:bg-orange-50 dark:border-orange-500/30 dark:bg-orange-500/10'
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900 dark:text-slate-100">{r.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-slate-300">
                  {r.bedNumber && <span className="text-gray-400 dark:text-slate-500">{tr('Bed', 'Lit')} {r.bedNumber}</span>}
                  <span className="flex items-center gap-1 font-medium">
                    {r.currentSpO2 != null && <>{r.currentSpO2}%</>}
                    <ArrowDownRight className="h-3.5 w-3.5 text-danger-500" />
                    <span className={clsx('font-bold', severe ? 'text-danger-600 dark:text-danger-400' : 'text-orange-600 dark:text-orange-400')}>
                      {r.predictedSpO2}%
                    </span>
                  </span>
                  {r.dropPct != null && <span className="text-danger-500">−{r.dropPct} pts</span>}
                  <span className="text-gray-400 dark:text-slate-500">{Math.round(r.confidence * 100)}% {tr('conf.', 'conf.')}</span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className={clsx(
                  'flex items-center gap-1 font-mono text-base font-bold tabular-nums',
                  overdue ? 'text-danger-600 dark:text-danger-400' : 'text-gray-800 dark:text-slate-100'
                )}>
                  <TimerReset className="h-4 w-4" />
                  {overdue ? tr('NOW', 'MAINT.') : fmtCountdown(remaining)}
                </div>
                <p className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                  {overdue ? tr('reassess', 'réévaluer') : tr('to forecast', 'avant prév.')}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
