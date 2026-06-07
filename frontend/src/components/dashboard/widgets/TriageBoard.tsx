import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Heart, Droplet } from 'lucide-react';
import clsx from 'clsx';
import type { TriageCard } from './types';

interface Props {
  triage: { critical: TriageCard[]; watch: TriageCard[]; stable: TriageCard[] };
  tr: (en: string, fr: string) => string;
}

type ColumnKey = 'critical' | 'watch' | 'stable';

const COLUMN_STYLES: Record<ColumnKey, { header: string; dot: string; card: string }> = {
  critical: {
    header: 'text-danger-700 dark:text-danger-300',
    dot: 'bg-danger-500',
    card: 'border-danger-200 bg-danger-50/60 dark:border-danger-500/30 dark:bg-danger-500/10',
  },
  watch: {
    header: 'text-warning-700 dark:text-warning-300',
    dot: 'bg-warning-500',
    card: 'border-warning-200 bg-warning-50/60 dark:border-warning-500/30 dark:bg-warning-500/10',
  },
  stable: {
    header: 'text-success-700 dark:text-success-300',
    dot: 'bg-success-500',
    card: 'border-success-200 bg-success-50/60 dark:border-success-500/30 dark:bg-success-500/10',
  },
};

export default function TriageBoard({ triage, tr }: Props) {
  const navigate = useNavigate();

  const columns: { key: ColumnKey; title: string; rows: TriageCard[] }[] = [
    { key: 'critical', title: tr('Critical', 'Critique'), rows: triage.critical },
    { key: 'watch', title: tr('Watch', 'Surveillance'), rows: triage.watch },
    { key: 'stable', title: tr('Stable', 'Stable'), rows: triage.stable },
  ];

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Triage Board', 'Tableau de triage')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Live patient distribution by acuity', 'Répartition des patients par gravité')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <LayoutGrid className="h-5 w-5" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {columns.map((col) => {
          const s = COLUMN_STYLES[col.key];
          return (
            <div key={col.key} className="flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={clsx('h-2.5 w-2.5 rounded-full', s.dot)} />
                  <span className={clsx('text-sm font-semibold', s.header)}>{col.title}</span>
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                  {col.rows.length}
                </span>
              </div>

              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {col.rows.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-gray-200 py-6 text-center text-xs text-gray-400 dark:border-slate-700 dark:text-slate-500">
                    {tr('Empty', 'Vide')}
                  </p>
                ) : (
                  col.rows.map((p) => (
                    <button
                      key={p.patientId}
                      onClick={() => navigate(`/patients/${p.patientId}`)}
                      className={clsx('w-full rounded-lg border p-2.5 text-left transition-transform hover:-translate-y-0.5', s.card)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">{p.name}</p>
                        <span className="shrink-0 text-[10px] font-bold text-gray-400 dark:text-slate-500">
                          {p.riskScore}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
                        {p.bedNumber && <span>{tr('Bed', 'Lit')} {p.bedNumber}</span>}
                        {p.heartRate != null && (
                          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{p.heartRate}</span>
                        )}
                        {p.spO2 != null && (
                          <span className="flex items-center gap-1"><Droplet className="h-3 w-3" />{p.spO2}%</span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
