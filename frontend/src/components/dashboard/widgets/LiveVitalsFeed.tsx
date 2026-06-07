import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Droplet, Thermometer, Radio } from 'lucide-react';
import clsx from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import type { LiveVital } from './types';

interface Props {
  vitals: LiveVital[];
  connected: boolean;
  tr: (en: string, fr: string) => string;
}

const hrColor = (hr: number | null) =>
  hr == null ? 'text-gray-400' : hr > 120 || hr < 50 ? 'text-danger-500' : hr > 100 ? 'text-warning-500' : 'text-gray-700 dark:text-slate-200';
const spo2Color = (s: number | null) =>
  s == null ? 'text-gray-400' : s < 90 ? 'text-danger-500' : s < 94 ? 'text-warning-500' : 'text-success-600';

export default function LiveVitalsFeed({ vitals, connected, tr }: Props) {
  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('Live Vitals Feed', 'Flux des signes vitaux')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {tr('Most recent readings across the hospital', "Dernières mesures de l'hôpital")}
          </p>
        </div>
        <span
          className={clsx(
            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
            connected
              ? 'bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-300'
              : 'bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400'
          )}
        >
          <span className={clsx('relative flex h-2 w-2', connected && 'animate-pulse')}>
            <span className={clsx('inline-flex h-2 w-2 rounded-full', connected ? 'bg-success-500' : 'bg-gray-400')} />
          </span>
          {connected ? tr('Live', 'En direct') : tr('Polling', 'Sondage')}
        </span>
      </div>

      <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {vitals.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">
              {tr('Waiting for readings…', 'En attente de mesures…')}
            </p>
          )}
          {vitals.map((v) => (
            <motion.div
              key={`${v.patientId || v.bedNumber}-${v.timestamp}`}
              layout
              initial={{ opacity: 0, y: -8, backgroundColor: 'rgba(59,130,246,0.10)' }}
              animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(0,0,0,0)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-2.5 dark:border-slate-800"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                  {v.name || (v.bedNumber ? `${tr('Bed', 'Lit')} ${v.bedNumber}` : tr('Patient', 'Patient'))}
                </p>
                {v.timestamp && (
                  <p className="text-[11px] text-gray-400 dark:text-slate-500">
                    {formatDistanceToNow(new Date(v.timestamp), { addSuffix: true })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-4 font-mono text-sm tabular-nums">
                <span className={clsx('flex items-center gap-1', hrColor(v.heartRate))}>
                  <Heart className="h-3.5 w-3.5" />{v.heartRate ?? '—'}
                </span>
                <span className={clsx('flex items-center gap-1', spo2Color(v.spO2))}>
                  <Droplet className="h-3.5 w-3.5" />{v.spO2 != null ? `${v.spO2}%` : '—'}
                </span>
                <span className="flex items-center gap-1 text-gray-600 dark:text-slate-300">
                  <Thermometer className="h-3.5 w-3.5" />{v.temperature != null ? `${v.temperature}°` : '—'}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {!connected && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-slate-500">
          <Radio className="h-3 w-3" />
          {tr('Run a simulation to stream live vitals.', 'Lancez une simulation pour diffuser les signes vitaux.')}
        </p>
      )}
    </div>
  );
}
