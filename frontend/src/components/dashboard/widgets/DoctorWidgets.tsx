import { RefreshCw, Stethoscope } from 'lucide-react';
import { useLanguageStore } from '../../../store/languageStore';
import { useMyWidgets } from './useMyWidgets';
import RiskLeaderboard from './RiskLeaderboard';
import DeteriorationWatchlist from './DeteriorationWatchlist';
import RosterVitals from './RosterVitals';
import AlertInbox from './AlertInbox';

export default function DoctorWidgets() {
  const language = useLanguageStore((s) => s.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const { data, loading, error, refresh } = useMyWidgets();

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="card flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-gray-500 dark:text-slate-400">{tr('Could not load your widgets.', 'Impossible de charger vos widgets.')}</p>
        <button onClick={refresh} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="h-4 w-4" /> {tr('Retry', 'Réessayer')}
        </button>
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
            <Stethoscope className="h-4 w-4" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100">
            {tr('My Panel — Live', 'Mon panel — En direct')}
            <span className="ml-2 text-sm font-normal text-gray-400">({data.scope.patientCount} {tr('patients', 'patients')})</span>
          </h2>
        </div>
        <button onClick={refresh} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-slate-200">
          <RefreshCw className="h-3.5 w-3.5" /> {tr('Auto-refresh 20s', 'Actualisation 20s')}
        </button>
      </div>

      <RosterVitals rows={data.roster} tr={tr} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RiskLeaderboard rows={data.riskLeaderboard} tr={tr} />
        <DeteriorationWatchlist rows={data.deterioration} tr={tr} />
      </div>

      <AlertInbox alerts={data.alertInbox} tr={tr} onChanged={refresh} />
    </div>
  );
}
