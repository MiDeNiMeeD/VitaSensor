import { RefreshCw, LayoutDashboard } from 'lucide-react';
import { useLanguageStore } from '../../../store/languageStore';
import { useDashboardWidgets } from './useDashboardWidgets';
import RiskLeaderboard from './RiskLeaderboard';
import LiveVitalsFeed from './LiveVitalsFeed';
import TriageBoard from './TriageBoard';
import DeteriorationWatchlist from './DeteriorationWatchlist';
import AlertActivity from './AlertActivity';
import ShiftHandover from './ShiftHandover';
import FloorHeatmap3D from './FloorHeatmap3D';

export default function DashboardWidgets() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const { data, liveVitals, loading, error, socketConnected, refresh } = useDashboardWidgets();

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
        <p className="text-sm text-gray-500 dark:text-slate-400">
          {tr('Could not load operations widgets.', "Impossible de charger les widgets d'opérations.")}
        </p>
        <button onClick={refresh} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="h-4 w-4" /> {tr('Retry', 'Réessayer')}
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
            <LayoutDashboard className="h-4 w-4" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100">
            {tr('Live Operations', 'Opérations en direct')}
          </h2>
        </div>
        <button
          onClick={refresh}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-slate-200"
          title={tr('Refresh', 'Actualiser')}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {tr('Auto-refresh 15s', 'Actualisation 15s')}
        </button>
      </div>

      {/* Shift handover banner */}
      <ShiftHandover handover={data.handover} tr={tr} />

      {/* Risk + deterioration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RiskLeaderboard rows={data.riskLeaderboard} tr={tr} />
        <DeteriorationWatchlist rows={data.deterioration} tr={tr} />
      </div>

      {/* Triage board */}
      <TriageBoard triage={data.triage} tr={tr} />

      {/* Live vitals + alert activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <LiveVitalsFeed vitals={liveVitals} connected={socketConnected} tr={tr} />
        <AlertActivity activity={data.alertActivity} tr={tr} />
      </div>

      {/* 3D floor heatmap */}
      <FloorHeatmap3D floors={data.floorMap} tr={tr} />
    </div>
  );
}
