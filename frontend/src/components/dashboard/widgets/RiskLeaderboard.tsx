import { useNavigate } from 'react-router-dom';
import { TrendingUp, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { RISK_LEVEL_HEX, type RiskRow } from './types';

interface Props {
  rows: RiskRow[];
  tr: (en: string, fr: string) => string;
}

const levelBadge: Record<string, string> = {
  critical: 'badge-danger',
  high: 'badge-warning',
  moderate: 'badge-warning',
  low: 'badge-success',
};

export default function RiskLeaderboard({ rows, tr }: Props) {
  const navigate = useNavigate();

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('AI Risk Leaderboard', 'Classement de risque IA')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Top 10 highest-risk patients, ranked by model', 'Top 10 des patients à risque, classés par le modèle')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-danger-50 text-danger-600 dark:bg-danger-500/10 dark:text-danger-300">
          <TrendingUp className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-2">
        {rows.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">{tr('No data', 'Aucune donnée')}</p>
        )}
        {rows.map((r, i) => (
          <button
            key={r.patientId}
            onClick={() => navigate(`/patients/${r.patientId}`)}
            className="group flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 text-left transition-colors hover:bg-gray-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
          >
            <span className="w-5 shrink-0 text-center text-sm font-bold text-gray-400 dark:text-slate-500">
              {i + 1}
            </span>

            {/* Risk score dial */}
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-11 w-11 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-gray-200 dark:text-slate-700" />
                <circle
                  cx="18" cy="18" r="15.5" fill="none"
                  stroke={RISK_LEVEL_HEX[r.riskLevel]}
                  strokeWidth="3.5" strokeLinecap="round"
                  strokeDasharray={`${(r.riskScore / 100) * 97.4} 97.4`}
                />
              </svg>
              <span className="absolute text-xs font-bold text-gray-800 dark:text-slate-100">{r.riskScore}</span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-semibold text-gray-900 dark:text-slate-100">{r.name}</p>
                <span className={clsx('badge text-[10px] capitalize', levelBadge[r.riskLevel])}>{r.riskLevel}</span>
              </div>
              <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                {r.bedNumber && <>{tr('Bed', 'Lit')} {r.bedNumber} · </>}
                {r.factors.length > 0 ? r.factors.slice(0, 3).join(' · ') : tr('Status', 'Statut') + ' ' + r.status}
              </p>
            </div>

            <div className="hidden shrink-0 text-right sm:block">
              <p className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">{r.modelType}</p>
              {r.confidence != null && (
                <p className="text-xs font-medium text-gray-600 dark:text-slate-300">
                  {Math.round(r.confidence * 100)}% {tr('conf.', 'conf.')}
                </p>
              )}
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-slate-600" />
          </button>
        ))}
      </div>
    </div>
  );
}
