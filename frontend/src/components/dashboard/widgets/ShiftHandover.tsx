import { ClipboardList, Sun, Sunset, Moon, AlertTriangle, Activity, UserPlus, Brain } from 'lucide-react';
import type { Handover } from './types';

interface Props {
  handover: Handover;
  tr: (en: string, fr: string) => string;
}

const SHIFT_META = {
  DAY: { icon: Sun, label: { en: 'Day shift', fr: 'Quart de jour' }, range: '07:00 – 15:00' },
  EVENING: { icon: Sunset, label: { en: 'Evening shift', fr: 'Quart du soir' }, range: '15:00 – 23:00' },
  NIGHT: { icon: Moon, label: { en: 'Night shift', fr: 'Quart de nuit' }, range: '23:00 – 07:00' },
} as const;

export default function ShiftHandover({ handover, tr }: Props) {
  const meta = SHIFT_META[handover.shift];
  const ShiftIcon = meta.icon;

  const metrics = [
    { icon: Activity, value: handover.criticalPatients, label: tr('Critical', 'Critiques'), tone: 'text-danger-600 dark:text-danger-400' },
    { icon: AlertTriangle, value: handover.openAlerts, label: tr('Open alerts', 'Alertes ouvertes'), tone: 'text-warning-600 dark:text-warning-400' },
    { icon: Brain, value: handover.deteriorationRisks, label: tr('Deterioration', 'Détériorations'), tone: 'text-orange-600 dark:text-orange-400' },
    { icon: UserPlus, value: handover.admissionsToday, label: tr('Admissions', 'Admissions'), tone: 'text-primary-600 dark:text-primary-400' },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Shift Handover', 'Transmission de quart')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Summary to brief the next team', "Résumé pour l'équipe suivante")}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-1.5 text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
          <ShiftIcon className="h-4 w-4" />
          <div className="leading-tight">
            <p className="text-sm font-semibold">{tr(meta.label.en, meta.label.fr)}</p>
            <p className="text-[10px] opacity-70">{meta.range}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <Icon className={`h-4 w-4 ${m.tone}`} />
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-slate-100">{m.value}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">{m.label}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
          <ClipboardList className="h-4 w-4" />
          {tr('Top concerns this shift', 'Priorités de ce quart')}
        </div>
        <ol className="space-y-2">
          {handover.topConcerns.length === 0 && (
            <li className="text-sm text-gray-400 dark:text-slate-500">{tr('No critical concerns 🎉', 'Aucune priorité critique 🎉')}</li>
          )}
          {handover.topConcerns.map((c, i) => (
            <li key={i} className="flex items-start gap-3 rounded-lg border border-gray-100 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger-100 text-[11px] font-bold text-danger-700 dark:bg-danger-500/20 dark:text-danger-300">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-slate-100">
                  {c.name}
                  {c.bedNumber && <span className="ml-1 text-xs text-gray-400 dark:text-slate-500">· {tr('Bed', 'Lit')} {c.bedNumber}</span>}
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400">{c.reason} · {tr('risk', 'risque')} {c.riskScore}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-400 dark:border-slate-800 dark:text-slate-500">
        <span>{tr('Unacknowledged', 'Non acquittées')}: <strong className="text-gray-600 dark:text-slate-300">{handover.unacknowledgedAlerts}</strong></span>
        <span>{tr('Escalated', 'Escaladées')}: <strong className="text-gray-600 dark:text-slate-300">{handover.escalatedAlerts}</strong></span>
        <span>{tr('AI predictions', 'Prédictions IA')}: <strong className="text-gray-600 dark:text-slate-300">{handover.predictionsToday}</strong></span>
      </div>
    </div>
  );
}
