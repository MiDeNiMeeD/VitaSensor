import { useEffect, useState } from 'react';
import { Users, AlertTriangle, Activity, Heart } from 'lucide-react';
import api from '../../lib/api';
import StatsCard from './StatsCard';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useAuthStore } from '../../store/authStore';
import { resolveMediaUrl } from '../../lib/media';
import { useLanguageStore } from '../../store/languageStore';
import NurseWidgets from './widgets/NurseWidgets';

interface NurseDashboardData {
  role: string;
  nurse: {
    name: string;
    shift: string;
    certificationLevel?: string;
    department?: string;
  };
  patients: {
    total: number;
    critical: number;
  };
  alerts: {
    active: number;
    critical: number;
  };
}

export default function NurseDashboard() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const user = useAuthStore((state) => state.user);
  const [dashboardData, setDashboardData] = useState<NurseDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  const profileImageUrl = resolveMediaUrl(user?.profilePicture);

  useEffect(() => {
    fetchNurseDashboard();
  }, []);

  const fetchNurseDashboard = async () => {
    try {
      const response = await api.get('/dashboard');
      setDashboardData(response.data.data);
    } catch (error: any) {
      toast.error(tr('Failed to load dashboard', 'Echec du chargement du tableau de bord'));
    } finally {
      setLoading(false);
    }
  };

  const getShiftColor = (shift: string) => {
    switch (shift) {
      case 'DAY':
        return 'bg-warning-100 text-warning-800 ring-warning-600/20 dark:bg-warning-500/15 dark:text-warning-200';
      case 'NIGHT':
        return 'bg-indigo-100 text-indigo-800 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-200';
      case 'EVENING':
        return 'bg-purple-100 text-purple-800 ring-purple-600/20 dark:bg-purple-500/15 dark:text-purple-200';
      default:
        return 'bg-gray-100 text-gray-700 ring-gray-500/20 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Nurse Info Card */}
      <div className="card overflow-hidden bg-gradient-to-r from-success-600 to-success-500 text-white">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="h-20 w-20 shrink-0">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt="Profile"
                className="h-full w-full rounded-2xl object-cover ring-2 ring-white/40"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-2xl bg-white/15 text-2xl font-semibold text-white ring-2 ring-white/30">
                {initials || 'N'}
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{dashboardData?.nurse.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={clsx('badge capitalize', getShiftColor(dashboardData?.nurse.shift || ''))}>
                {dashboardData?.nurse.shift} {tr('Shift', 'Service')}
              </span>
              {dashboardData?.nurse.certificationLevel && (
                <span className="badge bg-white/15 text-white ring-white/30">
                  {dashboardData.nurse.certificationLevel}
                </span>
              )}
            </div>
            {dashboardData?.nurse.department && (
              <p className="mt-2 text-sm text-white/80">
                {tr('Department', 'Departement')}: {dashboardData.nurse.department}
              </p>
            )}
          </div>
          <div className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <Heart className="h-7 w-7 text-white" />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title={tr('Assigned Patients', 'Patients assignes')}
          value={dashboardData?.patients.total || 0}
          subtitle={tr('Total assigned', 'Total assigne')}
          icon={Users}
          color="blue"
        />
        <StatsCard
          title={tr('Critical Patients', 'Patients critiques')}
          value={dashboardData?.patients.critical || 0}
          subtitle={tr('Require attention', 'Necessitent attention')}
          icon={Activity}
          color="red"
        />
        <StatsCard
          title={tr('Active Alerts', 'Alertes actives')}
          value={dashboardData?.alerts.active || 0}
          subtitle={tr(`${dashboardData?.alerts.critical || 0} critical`, `${dashboardData?.alerts.critical || 0} critiques`)}
          icon={AlertTriangle}
          color="orange"
        />
      </div>

      {/* My Shift live widgets */}
      <NurseWidgets />
    </div>
  );
}
