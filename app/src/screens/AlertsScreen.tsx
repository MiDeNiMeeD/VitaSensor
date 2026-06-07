import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { StatCard } from '../components/StatCard';
import { Card, Button, Input, Badge, StatusBadge, EmptyState } from '../components/ui';
import { api } from '../services/api';
import { colors, radius, spacing, statusColors, typography } from '../theme';
import { useLanguageStore } from '../store/languageStore';
import { StatusBar } from 'react-native';

type AlertItem = {
  _id?: string;
  id?: string;
  patient?: { _id?: string; id?: string; firstName?: string; lastName?: string };
  type?: string;
  severity?: string;
  status?: string;
  message?: string;
  description?: string;
  timestamp?: string;
};

type SeverityFilter = 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
type StatusFilter = 'ALL' | 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ESCALATED';
type TimeFilter = 'ALL' | '1H' | '6H' | '24H' | '7D';

const pageSize = 10;

function severityTone(sev: string) {
  if (sev === 'CRITICAL') return colors.danger;
  if (sev === 'HIGH') return '#EA580C';
  if (sev === 'MEDIUM') return colors.warning;
  return colors.info;
}

export function AlertsScreen() {
  const language = useLanguageStore((state) => state.language);
  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);
  const [initialLoading, setInitialLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('24H');
  const [currentPage, setCurrentPage] = useState(1);
  const [lastRefreshAt, setLastRefreshAt] = useState<Date | null>(null);

  const fetchAlerts = async (refreshAi = false, silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setInitialLoading(true);
      const response = await api.get(
        `/alerts?limit=80&includeResolved=true${refreshAi ? '&refreshAi=true' : ''}`,
        { timeout: 12000 },
      );
      setAlerts(response.data?.data?.alerts || []);
      setLastRefreshAt(new Date());
    } finally {
      if (silent) setRefreshing(false);
      else setInitialLoading(false);
    }
  };

  const handleAcknowledge = async (alertId: string) => {
    try {
      setActionLoadingId(alertId);
      await api.post(`/alerts/${alertId}/acknowledge`);
      await fetchAlerts(false, true);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleResolve = async (alertId: string) => {
    try {
      setActionLoadingId(alertId);
      await api.post(`/alerts/${alertId}/resolve`);
      await fetchAlerts(false, true);
    } finally {
      setActionLoadingId(null);
    }
  };

  const totalAlerts = alerts.length;
  const criticalAlerts = alerts.filter(
    (alert) => String(alert.severity || '').toUpperCase() === 'CRITICAL',
  ).length;
  const pendingAlerts = alerts.filter(
    (alert) => String(alert.status || '').toUpperCase() === 'PENDING',
  ).length;
  const impactedPatients = new Set(
    alerts
      .map((alert) => alert.patient?._id || alert.patient?.id || alert.patient?.lastName)
      .filter(Boolean),
  ).size;

  const availableTypes = useMemo(() => {
    const set = new Set(
      alerts.map((alert) => String(alert.type || '').toUpperCase()).filter((value) => Boolean(value)),
    );
    return Array.from(set).sort();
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

    return alerts.filter((alert) => {
      const patientName = `${alert.patient?.firstName || ''} ${alert.patient?.lastName || ''}`
        .trim()
        .toLowerCase();
      const message = String(alert.message || '').toLowerCase();
      const description = String(alert.description || '').toLowerCase();
      const type = String(alert.type || '').toUpperCase();
      const status = String(alert.status || '').toUpperCase();
      const severity = String(alert.severity || '').toUpperCase();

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
        const ts = alert.timestamp ? new Date(alert.timestamp).getTime() : 0;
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
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    void fetchAlerts(false, false);
    const interval = setInterval(() => {
      void fetchAlerts(false, true);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const FilterRow = <T extends string>({
    label,
    options,
    value,
    onChange,
  }: {
    label: string;
    options: T[];
    value: T;
    onChange: (v: T) => void;
  }) => (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <View style={styles.chipWrap}>
        {options.map((opt) => {
          const active = value === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => onChange(opt)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={active ? styles.chipTextActive : styles.chipText}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenContainer
      title={tr('Alerts', 'Alertes')}
      subtitle={`${tr('Last refresh', 'Derniere actualisation')}: ${
        lastRefreshAt ? lastRefreshAt.toLocaleTimeString() : '--'
      }`}
      headerRight={
        <Pressable style={styles.refreshBtn} onPress={() => void fetchAlerts(false, true)} hitSlop={8}>
          <MaterialCommunityIcons name="refresh" size={20} color={colors.primary} />
        </Pressable>
      }
      refreshing={refreshing}
      onRefresh={() => void fetchAlerts(false, true)}
      style={{     marginTop: StatusBar.currentHeight || 0,
}}
    >
      <View style={styles.grid}>
        <StatCard
          compact
          title={tr('Total Alerts', 'Total alertes')}
          value={totalAlerts}
          subtitle={tr(`${criticalAlerts} critical`, `${criticalAlerts} critiques`)}
          icon="alert-outline"
          color={colors.warning}
        />
        <StatCard
          compact
          title={tr('Pending', 'En attente')}
          value={pendingAlerts}
          subtitle={tr(`${impactedPatients} patients`, `${impactedPatients} patients`)}
          icon="bell-ring-outline"
          color={colors.primary}
        />
      </View>

      <Card>
        <Input
          icon="magnify"
          placeholder={tr('Search patient, message, type...', 'Rechercher patient, message, type...')}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
        <View style={{ height: spacing.md }} />
        <FilterRow
          label={tr('Severity', 'Severite')}
          options={['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as SeverityFilter[]}
          value={severityFilter}
          onChange={setSeverityFilter}
        />
        <FilterRow
          label={tr('Status', 'Statut')}
          options={['ALL', 'PENDING', 'ACKNOWLEDGED', 'RESOLVED', 'ESCALATED'] as StatusFilter[]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <FilterRow
          label={tr('Time', 'Temps')}
          options={['ALL', '1H', '6H', '24H', '7D'] as TimeFilter[]}
          value={timeFilter}
          onChange={setTimeFilter}
        />
        <FilterRow
          label={tr('Type', 'Type')}
          options={['ALL', ...availableTypes]}
          value={typeFilter}
          onChange={setTypeFilter}
        />
      </Card>

      {initialLoading && alerts.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
      ) : null}

      <FlatList
        data={paginatedAlerts}
        keyExtractor={(item) => item._id || item.id || Math.random().toString(36)}
        scrollEnabled={false}
        ListEmptyComponent={
          !initialLoading ? (
            <EmptyState
              icon="bell-check-outline"
              title={tr('No alerts found', 'Aucune alerte trouvee')}
              message={tr('No alerts match the current filters.', 'Aucune alerte ne correspond aux filtres.')}
            />
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        renderItem={({ item }) => {
          const sev = String(item.severity || 'MEDIUM').toUpperCase();
          const status = String(item.status || 'PENDING').toUpperCase();
          const alertId = item._id || item.id || '';
          const isBusy = actionLoadingId === alertId;
          const tone = severityTone(sev);
          const resolved = status === 'RESOLVED';
          return (
            <Card padded={false} accentColor={tone}>
              <View style={styles.cardBody}>
                <View style={styles.cardTop}>
                  <View style={[styles.sevIcon, { backgroundColor: `${tone}1A` }]}>
                    <MaterialCommunityIcons name="alert-circle" size={20} color={tone} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patientName} numberOfLines={1}>
                      {item.patient?.firstName || tr('Unknown', 'Inconnu')}{' '}
                      {item.patient?.lastName || tr('Patient', 'Patient')}
                    </Text>
                    <Text style={styles.message} numberOfLines={2}>
                      {item.message || tr('Alert', 'Alerte')}
                    </Text>
                  </View>
                  <Badge label={sev} color={tone} bg={`${tone}1A`} size="sm" />
                </View>

                {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}

                <View style={styles.metaRow}>
                  <Badge label={item.type || '--'} size="sm" />
                  <StatusBadge status={status} size="sm" />
                  <Text style={styles.time}>
                    {item.timestamp ? new Date(item.timestamp).toLocaleString() : '--'}
                  </Text>
                </View>

                {!resolved ? (
                  <View style={styles.actionRow}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={tr('Acknowledge', 'Accuser reception')}
                        size="sm"
                        variant="secondary"
                        fullWidth
                        loading={isBusy}
                        disabled={!alertId}
                        onPress={() => void handleAcknowledge(alertId)}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label={tr('Resolve', 'Resoudre')}
                        size="sm"
                        variant="success"
                        fullWidth
                        disabled={isBusy || !alertId}
                        onPress={() => void handleResolve(alertId)}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            </Card>
          );
        }}
      />

      {filteredAlerts.length > 0 ? (
        <Card style={styles.paginationRow} elevated={false}>
          <Text style={styles.meta}>
            {tr('Page', 'Page')} {currentPage}/{totalPages} - {filteredAlerts.length}{' '}
            {tr('alerts', 'alertes')}
          </Text>
          <View style={styles.paginationBtns}>
            <Pressable
              style={[styles.pageBtn, currentPage <= 1 && styles.pageBtnDisabled]}
              onPress={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage <= 1}
            >
              <MaterialCommunityIcons name="chevron-left" size={18} color={colors.text} />
            </Pressable>
            <Pressable
              style={[styles.pageBtn, currentPage >= totalPages && styles.pageBtnDisabled]}
              onPress={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage >= totalPages}
            >
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.text} />
            </Pressable>
          </View>
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, },
  refreshBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterGroup: { gap: 6, marginTop: spacing.sm },
  filterLabel: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  chipText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { fontSize: 12, color: colors.primaryDark, fontWeight: '700' },
  cardBody: { padding: spacing.lg, gap: spacing.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sevIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientName: { ...typography.h3 },
  message: { ...typography.callout, color: colors.textSecondary, marginTop: 2 },
  desc: { ...typography.caption },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  time: { ...typography.caption, color: colors.textSubtle, marginLeft: 'auto' },
  meta: { ...typography.caption },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  paginationBtns: { flexDirection: 'row', gap: spacing.sm },
  pageBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: { opacity: 0.4 },
});
