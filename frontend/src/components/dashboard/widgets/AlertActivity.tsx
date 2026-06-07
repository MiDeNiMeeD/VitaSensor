import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { BellRing } from 'lucide-react';
import type { AlertBucket } from './types';

interface Props {
  activity: { buckets: AlertBucket[]; total24h: number; critical24h: number };
  tr: (en: string, fr: string) => string;
}

const SEVERITY = [
  { key: 'critical', color: '#ef4444', label: { en: 'Critical', fr: 'Critique' } },
  { key: 'high', color: '#f97316', label: { en: 'High', fr: 'Élevé' } },
  { key: 'medium', color: '#eab308', label: { en: 'Medium', fr: 'Moyen' } },
  { key: 'low', color: '#3b82f6', label: { en: 'Low', fr: 'Faible' } },
] as const;

export default function AlertActivity({ activity, tr }: Props) {
  const peak = activity.buckets.reduce((m, b) => Math.max(m, b.total), 0);
  const peakBucket = activity.buckets.find((b) => b.total === peak && peak > 0);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Alert Activity (24h)', 'Activité des alertes (24h)')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Hourly alert volume by severity', 'Volume horaire par gravité')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-300">
          <BellRing className="h-5 w-5" />
        </div>
      </div>

      {/* Summary chips */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <p className="text-xs text-gray-500 dark:text-slate-400">{tr('Total', 'Total')}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-slate-100">{activity.total24h}</p>
        </div>
        <div className="rounded-xl border border-danger-100 bg-danger-50/60 p-3 dark:border-danger-500/30 dark:bg-danger-500/10">
          <p className="text-xs text-danger-600 dark:text-danger-300">{tr('Critical', 'Critiques')}</p>
          <p className="text-2xl font-bold text-danger-700 dark:text-danger-300">{activity.critical24h}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <p className="text-xs text-gray-500 dark:text-slate-400">{tr('Peak hour', 'Heure de pointe')}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-slate-100">{peakBucket ? peakBucket.label : '—'}</p>
        </div>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={activity.buckets} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-gray-200 dark:stroke-slate-700" />
            <XAxis dataKey="label" interval={3} tick={{ fontSize: 11 }} className="text-gray-400" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} className="text-gray-400" tickLine={false} axisLine={false} width={32} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }}
              labelFormatter={(l) => `${l}`}
            />
            {SEVERITY.map((s) => (
              <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} radius={s.key === 'critical' ? [3, 3, 0, 0] : undefined} maxBarSize={18} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {SEVERITY.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
            {tr(s.label.en, s.label.fr)}
          </span>
        ))}
      </div>
    </div>
  );
}
