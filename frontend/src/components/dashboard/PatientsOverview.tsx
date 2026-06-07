import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import api from '../../lib/api';
import clsx from 'clsx';
import { useLanguageStore } from '../../store/languageStore';

export default function PatientsOverview() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientsOverview();
  }, []);

  const fetchPatientsOverview = async () => {
    try {
      const response = await api.get('/dashboard/patients-overview');
      setStatusData(response.data.data.statusDistribution);
    } catch (error) {
      console.error('Failed to fetch patients overview');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CRITICAL':
        return 'bg-danger-500';
      case 'IN_TREATMENT':
        return 'bg-warning-500';
      case 'STABLE':
        return 'bg-success-500';
      case 'ADMITTED':
        return 'bg-primary-500';
      default:
        return 'bg-gray-400';
    }
  };

  const totalPatients = statusData.reduce((sum, item) => sum + item._count, 0);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title">{tr('Patients Overview', 'Apercu des patients')}</h2>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <Users className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="skeleton h-4 w-24" />
                  <div className="skeleton h-4 w-12" />
                </div>
                <div className="skeleton h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : statusData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-slate-800">
              <Users className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">{tr('No patient data', 'Aucune donnee patient')}</p>
          </div>
        ) : (
          <>
            {/* Status Bars */}
            {statusData.map((item) => (
              <div key={item.status}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium capitalize text-gray-700 dark:text-slate-300">
                    {item.status.replace('_', ' ')}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-slate-400">
                    {item._count} ({Math.round((item._count / totalPatients) * 100)}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
                  <div
                    className={clsx('h-2 rounded-full transition-all', getStatusColor(item.status))}
                    style={{
                      width: `${(item._count / totalPatients) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}

            {/* Total */}
            <div className="border-t border-gray-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900 dark:text-slate-100">{tr('Total Patients', 'Total patients')}</span>
                <span className="text-2xl font-bold tracking-tight text-gray-900 dark:text-slate-100">{totalPatients}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
