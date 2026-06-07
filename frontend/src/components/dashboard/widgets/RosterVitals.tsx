import { useNavigate } from 'react-router-dom';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { Users, Heart, Droplet, Thermometer, ChevronRight, Clock } from 'lucide-react';
import clsx from 'clsx';
import { RISK_LEVEL_HEX } from './types';
import type { RosterRow } from './myTypes';

interface Props {
  rows: RosterRow[];
  tr: (en: string, fr: string) => string;
}

const fmtAge = (sec: number | null, tr: Props['tr']): string => {
  if (sec == null) return tr('no data', 'aucune donnée');
  const m = Math.round(sec / 60);
  if (m < 60) return tr(`${m}m ago`, `il y a ${m}m`);
  const h = Math.floor(m / 60);
  return tr(`${h}h ${m % 60}m ago`, `il y a ${h}h ${m % 60}m`);
};

const hrColor = (hr: number | null) =>
  hr == null ? 'text-gray-400' : hr > 120 || hr < 50 ? 'text-danger-500' : hr > 100 ? 'text-warning-500' : 'text-gray-700 dark:text-slate-200';
const spo2Color = (s: number | null) =>
  s == null ? 'text-gray-400' : s < 90 ? 'text-danger-500' : s < 94 ? 'text-warning-500' : 'text-success-600';

export default function RosterVitals({ rows, tr }: Props) {
  const navigate = useNavigate();

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('My Patients — Vitals', 'Mes patients — Signes vitaux')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Risk, latest vitals & recent SpO₂ trend', 'Risque, dernières mesures & tendance SpO₂')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <Users className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-2">
        {rows.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">{tr('No assigned patients', 'Aucun patient assigné')}</p>
        )}
        {rows.map((r) => {
          const trend = r.spO2 != null && r.spO2 < 94;
          return (
            <button
              key={r.patientId}
              onClick={() => navigate(`/patients/${r.patientId}`)}
              className="group flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 text-left transition-colors hover:bg-gray-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
            >
              {/* Risk dot */}
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: RISK_LEVEL_HEX[r.riskLevel] }}
                title={`${tr('Risk', 'Risque')} ${r.riskScore}`}
              >
                {r.riskScore}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900 dark:text-slate-100">{r.name}</p>
                <p className="flex items-center gap-1 truncate text-xs text-gray-400 dark:text-slate-500">
                  {r.bedNumber && <>{tr('Bed', 'Lit')} {r.bedNumber} · </>}
                  <Clock className="h-3 w-3" /> {fmtAge(r.lastVitalAgeSec, tr)}
                </p>
              </div>

              {/* Vitals */}
              <div className="hidden shrink-0 items-center gap-3 font-mono text-sm tabular-nums sm:flex">
                <span className={clsx('flex items-center gap-1', hrColor(r.heartRate))}>
                  <Heart className="h-3.5 w-3.5" />{r.heartRate ?? '—'}
                </span>
                <span className={clsx('flex items-center gap-1', spo2Color(r.spO2))}>
                  <Droplet className="h-3.5 w-3.5" />{r.spO2 != null ? `${r.spO2}%` : '—'}
                </span>
                <span className="flex items-center gap-1 text-gray-600 dark:text-slate-300">
                  <Thermometer className="h-3.5 w-3.5" />{r.temperature != null ? `${r.temperature}°` : '—'}
                </span>
              </div>

              {/* SpO2 sparkline */}
              <div className="h-9 w-20 shrink-0">
                {r.sparkline.length > 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={r.sparkline} margin={{ top: 4, bottom: 4, left: 0, right: 0 }}>
                      <YAxis domain={[80, 100]} hide />
                      <Line
                        type="monotone"
                        dataKey="spo2"
                        stroke={trend ? '#ef4444' : '#22c55e'}
                        strokeWidth={1.8}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] text-gray-300 dark:text-slate-600">—</div>
                )}
              </div>

              <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 dark:text-slate-600" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
