import { useState } from 'react';
import { LayoutGrid, BedDouble } from 'lucide-react';
import clsx from 'clsx';
import { STATUS_HEX, type FloorMap, type FloorBed } from './types';

interface Props {
  floor: FloorMap | null;
  tr: (en: string, fr: string) => string;
}

const LEGEND = [
  { status: 'CRITICAL', label: { en: 'Critical', fr: 'Critique' } },
  { status: 'MODERATE', label: { en: 'Moderate', fr: 'Modéré' } },
  { status: 'STABLE', label: { en: 'Stable', fr: 'Stable' } },
  { status: 'RECOVERING', label: { en: 'Recovering', fr: 'Récup.' } },
  { status: 'EMPTY', label: { en: 'Empty', fr: 'Vide' } },
];

const bedColor = (b: FloorBed) =>
  b.patientStatus && STATUS_HEX[b.patientStatus] ? STATUS_HEX[b.patientStatus] : STATUS_HEX.EMPTY;

export default function FloorMap2D({ floor, tr }: Props) {
  const [active, setActive] = useState<FloorBed | null>(null);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="section-title">{tr('My Floor', 'Mon étage')}</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            {floor ? `${floor.name} · ${floor.beds.length} ${tr('beds', 'lits')}` : tr('No floor assigned', 'Aucun étage assigné')}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-300">
          <LayoutGrid className="h-5 w-5" />
        </div>
      </div>

      {!floor || floor.beds.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-slate-800">
            <BedDouble className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">{tr('No beds to display', 'Aucun lit à afficher')}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-10">
            {floor.beds.map((b) => (
              <button
                key={b.bedNumber}
                onMouseEnter={() => setActive(b)}
                onFocus={() => setActive(b)}
                onClick={() => setActive(b)}
                className={clsx(
                  'group relative flex aspect-square items-center justify-center rounded-lg text-[10px] font-bold text-white/90 ring-1 ring-black/5 transition-transform hover:scale-110',
                  b.patientStatus === 'CRITICAL' && 'animate-pulse'
                )}
                style={{ backgroundColor: bedColor(b) }}
                title={`${tr('Bed', 'Lit')} ${b.bedNumber}${b.patientName ? ` · ${b.patientName} (${b.patientStatus})` : ` · ${tr('empty', 'vide')}`}`}
              >
                {b.bedNumber.split('-').pop()}
              </button>
            ))}
          </div>

          {/* Selected bed detail */}
          <div className="mt-3 min-h-[2.5rem] rounded-lg border border-gray-100 bg-gray-50/70 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/40">
            {active ? (
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-800 dark:text-slate-100">
                  {tr('Bed', 'Lit')} {active.bedNumber}
                  <span className="ml-1 text-xs text-gray-400">· {tr('Room', 'Salle')} {active.roomNumber}</span>
                </span>
                <span className="text-gray-600 dark:text-slate-300">
                  {active.patientName ? `${active.patientName} — ${active.patientStatus}` : tr('Unoccupied', 'Inoccupé')}
                </span>
              </div>
            ) : (
              <span className="text-gray-400 dark:text-slate-500">{tr('Hover or tap a bed', 'Survolez ou touchez un lit')}</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            {LEGEND.map((l) => (
              <span key={l.status} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: STATUS_HEX[l.status] }} />
                {tr(l.label.en, l.label.fr)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
