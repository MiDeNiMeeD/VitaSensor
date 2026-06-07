import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Activity,
  Bell,
  Users,
  Search,
  Clock,
  Check,
  CheckCircle2,
  ShieldAlert,
  Info,
  ChevronLeft,
  ChevronRight,
  BellOff,
} from 'lucide-react';
import api from '../lib/api';
import StatsCard from '../components/dashboard/StatsCard';
import { useLanguageStore } from '../store/languageStore';
import { format } from 'date-fns';

const severityBadge = (severity: string) => {
  switch (String(severity || '').toUpperCase()) {
    case 'CRITICAL':
      return 'badge-danger';
    case 'HIGH':
      return 'badge-warning';
    case 'MEDIUM':
      return 'badge-info';
    case 'LOW':
      return 'badge-neutral';
    default:
      return 'badge-neutral';
  }
};

const statusBadge = (status: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'RESOLVED':
      return 'badge-success';
    case 'PENDING':
      return 'badge-info';
    case 'ESCALATED':
      return 'badge-danger';
    case 'ACKNOWLEDGED':
      return 'badge-warning';
    default:
      return 'badge-neutral';
  }
};

const severityAccent = (severity: string) => {
  switch (String(severity || '').toUpperCase()) {
    case 'CRITICAL':
      return 'bg-danger-500';
    case 'HIGH':
      return 'bg-warning-500';
    case 'MEDIUM':
      return 'bg-primary-500';
    case 'LOW':
      return 'bg-gray-300 dark:bg-slate-600';
    default:
      return 'bg-gray-300 dark:bg-slate-600';
  }
};

const SeverityIcon = ({ severity }: { severity: string }) => {
  switch (String(severity || '').toUpperCase()) {
    case 'CRITICAL':
      return <ShieldAlert className="h-5 w-5 text-danger-600 dark:text-danger-300" />;
    case 'HIGH':
      return <AlertTriangle className="h-5 w-5 text-warning-600 dark:text-warning-300" />;
    case 'MEDIUM':
      return <Info className="h-5 w-5 text-primary-600 dark:text-primary-300" />;
    default:
      return <Bell className="h-5 w-5 text-gray-400 dark:text-slate-500" />;
  }
};

export default function AlertsPage() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [initialLoading, setInitialLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [lastRefreshAt, setLastRefreshAt] = useState<Date | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ESCALATED'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'ALL' | '1H' | '6H' | '24H' | '7D'>('24H');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const fetchAlerts = async (refreshAi = false, silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setInitialLoading(true);
      }

      const response = await api.get(
        `/alerts?limit=80&includeResolved=true${refreshAi ? '&refreshAi=true' : ''}`,
        { timeout: 12000 }
      );
      setAlerts(response.data?.data?.alerts || []);
      setLastRefreshAt(new Date());
    } catch (error) {
      console.error('Failed to fetch alerts');
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setInitialLoading(false);
      }
    }
  };

  const handleAcknowledge = async (alertId: string) => {
    try {
      setActionLoadingId(alertId);
      await api.post(`/alerts/${alertId}/acknowledge`);
      await fetchAlerts(false, true);
    } catch (error) {
      console.error('Failed to acknowledge alert');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleResolve = async (alertId: string) => {
    try {
      setActionLoadingId(alertId);
      await api.post(`/alerts/${alertId}/resolve`);
      await fetchAlerts(false, true);
    } catch (error) {
      console.error('Failed to resolve alert');
    } finally {
      setActionLoadingId(null);
    }
  };

  const totalAlerts = alerts.length;
  const criticalAlerts = alerts.filter(
    (alert: any) => (alert.severity || '').toUpperCase() === 'CRITICAL'
  ).length;
  const impactedPatients = new Set(
    alerts
      .map(
        (alert: any) => alert.patient?._id || alert.patient?.id || alert.patient?.lastName
      )
      .filter(Boolean)
  ).size;

  const pendingAlerts = useMemo(
    () => alerts.filter((alert: any) => String(alert.status || '').toUpperCase() === 'PENDING').length,
    [alerts]
  );

  const availableTypes = useMemo(() => {
    const types = Array.from(
      new Set(
        alerts
          .map((alert: any) => String(alert.type || '').toUpperCase())
          .filter((type: string) => Boolean(type))
      )
    );
    return types.sort();
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const now = Date.now();
    const rangeMs =
      timeFilter === '1H'
        ? 1 * 60 * 60 * 1000
        : timeFilter === '6H'
        ? 6 * 60 * 60 * 1000
        : timeFilter === '24H'
        ? 24 * 60 * 60 * 1000
        : timeFilter === '7D'
        ? 7 * 24 * 60 * 60 * 1000
        : null;

    return alerts.filter((alert: any) => {
      const patientName = `${alert?.patient?.firstName || ''} ${alert?.patient?.lastName || ''}`.trim().toLowerCase();
      const message = String(alert?.message || '').toLowerCase();
      const description = String(alert?.description || '').toLowerCase();
      const type = String(alert?.type || '').toUpperCase();
      const status = String(alert?.status || '').toUpperCase();
      const severity = String(alert?.severity || '').toUpperCase();

      const matchesSearch =
        !normalizedSearch ||
        patientName.includes(normalizedSearch) ||
        message.includes(normalizedSearch) ||
        description.includes(normalizedSearch) ||
        type.toLowerCase().includes(normalizedSearch);

      const matchesSeverity = severityFilter === 'ALL' || severity === severityFilter;
      const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
      const matchesType = typeFilter === 'ALL' || type === typeFilter;

      let matchesTime = true;
      if (rangeMs !== null) {
        const ts = alert?.timestamp ? new Date(alert.timestamp).getTime() : 0;
        matchesTime = Number.isFinite(ts) && ts >= now - rangeMs;
      }

      return matchesSearch && matchesSeverity && matchesStatus && matchesType && matchesTime;
    });
  }, [alerts, searchTerm, severityFilter, statusFilter, typeFilter, timeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAlerts.length / pageSize));

  const paginatedAlerts = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredAlerts.slice(start, start + pageSize);
  }, [filteredAlerts, currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, severityFilter, statusFilter, typeFilter, timeFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    fetchAlerts(false, false);

    const interval = setInterval(() => {
      fetchAlerts(false, true);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-warning-50 dark:bg-warning-500/10">
            <AlertTriangle className="h-6 w-6 text-warning-600 dark:text-warning-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{tr('Alerts', 'Alertes')}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {tr('AI-powered alerts from live and simulated vitals', 'Alertes basees sur IA depuis les signaux en direct et simules')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Clock className="h-4 w-4" />
          <span>
            {tr('Last refresh:', 'Dernier rafraichissement:')} {lastRefreshAt ? format(lastRefreshAt, 'HH:mm:ss') : '--'}
          </span>
          {refreshing && (
            <span className="badge badge-info">
              <span className="dot bg-primary-500 animate-pulse" />
              {tr('Refreshing...', 'Actualisation...')}
            </span>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title={tr('Total Alerts', 'Total alertes')}
          value={totalAlerts}
          subtitle={tr(`${criticalAlerts} critical`, `${criticalAlerts} critiques`)}
          icon={AlertTriangle}
          color="orange"
        />
        <StatsCard
          title={tr('Critical Alerts', 'Alertes critiques')}
          value={criticalAlerts}
          subtitle={tr('Immediate action', 'Action immediate')}
          icon={Activity}
          color="red"
        />
        <StatsCard
          title={tr('Pending Alerts', 'Alertes en attente')}
          value={pendingAlerts}
          subtitle={tr('Need triage', 'Necessitent un triage')}
          icon={Bell}
          color="blue"
        />
        <StatsCard
          title={tr('Impacted Patients', 'Patients impactes')}
          value={impactedPatients}
          subtitle={tr('Unique patients', 'Patients uniques')}
          icon={Users}
          color="green"
        />
      </div>

      {/* Search & Filters */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="section-title">{tr('Search & Filters', 'Recherche et filtres')}</h3>
          <span className="badge badge-neutral">
            {tr('Showing', 'Affichage')} {filteredAlerts.length} / {alerts.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="relative md:col-span-2 xl:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9"
              placeholder={tr('Search patient, message, type...', 'Rechercher patient, message, type...')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="input"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW')}
          >
            <option value="ALL">{tr('All severities', 'Toutes severites')}</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            className="input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ESCALATED')}
          >
            <option value="ALL">{tr('All statuses', 'Tous statuts')}</option>
            <option value="PENDING">PENDING</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="ESCALATED">ESCALATED</option>
          </select>

          <select
            className="input"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">{tr('All types', 'Tous types')}</option>
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as 'ALL' | '1H' | '6H' | '24H' | '7D')}
          >
            <option value="ALL">{tr('All time', 'Tout')}</option>
            <option value="1H">{tr('Last 1h', 'Derniere 1h')}</option>
            <option value="6H">{tr('Last 6h', 'Dernieres 6h')}</option>
            <option value="24H">{tr('Last 24h', 'Dernieres 24h')}</option>
            <option value="7D">{tr('Last 7d', 'Derniers 7j')}</option>
          </select>
        </div>
      </div>

      {/* Alerts list */}
      <div className="space-y-4">
        {initialLoading && alerts.length === 0 ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card flex items-center gap-4">
                <div className="skeleton h-10 w-10 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-1/3" />
                  <div className="skeleton h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-slate-800">
              <BellOff className="h-7 w-7 text-gray-400 dark:text-slate-500" />
            </div>
            <p className="mt-4 text-sm font-medium text-gray-900">
              {tr('No alerts found', 'Aucune alerte trouvee')}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {tr('No alerts found for current filters', 'Aucune alerte pour les filtres actuels')}
            </p>
          </div>
        ) : (
          paginatedAlerts.map((alert: any) => {
            const isLoading = actionLoadingId === (alert._id || alert.id);
            return (
              <div
                key={alert._id || alert.id}
                className="card card-hover relative overflow-hidden p-0"
              >
                <div className="flex">
                  {/* Severity accent */}
                  <div className={`w-1.5 shrink-0 ${severityAccent(alert.severity)}`} aria-hidden="true" />

                  <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-1 gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-800">
                        <SeverityIcon severity={alert.severity} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-slate-100">
                          {alert.patient?.firstName || 'Unknown'} {alert.patient?.lastName || 'Patient'}
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-600 dark:text-slate-300">{alert.message}</p>
                        {alert.description && (
                          <p className="mt-1 text-xs text-gray-500">{alert.description}</p>
                        )}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className={`badge ${severityBadge(alert.severity)}`}>
                            {alert.severity}
                          </span>
                          <span className="badge badge-neutral">{alert.type}</span>
                          <span className={`badge ${statusBadge(alert.status)}`}>
                            {alert.status}
                          </span>
                        </div>
                        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-gray-500">
                          <Clock className="h-3.5 w-3.5" />
                          {tr('Time:', 'Heure:')} {alert.timestamp ? format(new Date(alert.timestamp), 'PPp') : '--'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-2 sm:flex-col">
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(alert._id || alert.id)}
                        disabled={isLoading}
                        className="btn btn-primary btn-sm"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {tr('Acknowledge', 'Accuser reception')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolve(alert._id || alert.id)}
                        disabled={isLoading}
                        className="btn btn-secondary btn-sm"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {tr('Resolve', 'Resoudre')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {filteredAlerts.length > 0 && (
        <div className="surface flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-gray-600 dark:text-slate-300">
            {tr('Page', 'Page')} <span className="font-semibold text-gray-900 dark:text-slate-100">{currentPage}</span> / {totalPages}
            <span className="mx-1.5 text-gray-300">•</span>
            {filteredAlerts.length} {tr('alerts', 'alertes')}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
              {tr('Previous', 'Precedent')}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage >= totalPages}
            >
              {tr('Next', 'Suivant')}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
