import { useEffect, useState } from 'react';
import { Users, AlertTriangle, Activity } from 'lucide-react';
import api from '../../lib/api';
import StatsCard from './StatsCard';
import toast from 'react-hot-toast';
import { useLanguageStore } from '../../store/languageStore';
import DashboardWidgets from './widgets/DashboardWidgets';

interface AdminDashboardData {
  role: string;
  patients: {
    total: number;
    active: number;
    critical: number;
  };
  alerts: {
    active: number;
    critical: number;
  };
  beds: {
    total: number;
    occupied: number;
    available: number;
    occupancyRate: number;
  };
}

export default function AdminDashboard() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const dashboardRes = await api.get('/dashboard');
      setDashboardData(dashboardRes.data.data);
    } catch (error: any) {
      toast.error(tr('Failed to load dashboard', 'Echec du chargement du tableau de bord'));
    } finally {
      setLoading(false);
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
      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title={tr('Total Patients', 'Total patients')}
          value={dashboardData?.patients.total || 0}
          subtitle={tr(`${dashboardData?.patients.active || 0} active`, `${dashboardData?.patients.active || 0} actifs`)}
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

      {/* Live Operations widgets */}
      <DashboardWidgets />
    </div>
  );
}
