import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { StatCard } from '../components/StatCard';
import { Card, SectionHeader, StatusBadge, EmptyState, Avatar, Divider } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { statusColors } from '../theme/colors';
import { api, API_BASE_URL } from '../services/api';
import { useI18n } from '../i18n/useI18n';
import { StatusBar } from 'react-native';
type DashboardResponse = {
  role?: 'ADMIN' | 'DOCTOR' | 'NURSE';
  patients?: {
    total?: number;
    active?: number;
    critical?: number;
    list?: Array<{ _id: string; firstName?: string; lastName?: string; status?: string }>;
  };
  alerts?: {
    active?: number;
    critical?: number;
    recent?: Array<{
      _id: string;
      severity?: string;
      message?: string;
      patientId?: { firstName?: string; lastName?: string };
    }>;
  };
  beds?: { total?: number; occupied?: number; available?: number; occupancyRate?: number };
  doctor?: { specialization?: string; department?: string; profilePicture?: string | null };
  nurse?: { shift?: string; department?: string; profilePicture?: string | null };
};

function severityColor(severity?: string) {
  const value = String(severity || '').toUpperCase();
  if (value === 'CRITICAL') return colors.danger;
  if (value === 'HIGH' || value === 'MODERATE') return colors.warning;
  return colors.info;
}

export function DashboardScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);

  const role = user?.role || 'NURSE';

  const normalizeMediaUrl = (path?: string | null) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const host = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');
    return `${host}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const profileImageUrl = normalizeMediaUrl(
    role === 'DOCTOR'
      ? dashboard?.doctor?.profilePicture
      : role === 'NURSE'
        ? dashboard?.nurse?.profilePicture
        : null,
  );
  const userInitials =
    `${(user?.firstName || '').charAt(0)}${(user?.lastName || '').charAt(0)}`.toUpperCase() || 'U';

  const roleInfo = useMemo(() => {
    if (role === 'DOCTOR') {
      return dashboard?.doctor?.department || dashboard?.doctor?.specialization || '--';
    }
    if (role === 'NURSE') {
      return dashboard?.nurse?.department || dashboard?.nurse?.shift || '--';
    }
    return t('dashboard.occupiedBeds', {
      occupied: dashboard?.beds?.occupied || 0,
      total: dashboard?.beds?.total || 0,
    });
  }, [dashboard, role, t]);

  const load = async () => {
    setError(null);
    try {
      const response = await api.get('/dashboard');
      setDashboard(response.data?.data || null);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || t('dashboard.loadFailed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const recentAlerts = dashboard?.alerts?.recent || [];
  const patientList = dashboard?.patients?.list || [];

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      {/* Hero greeting */}
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          {role !== 'ADMIN' ? (
            profileImageUrl ? (
              <Image source={{ uri: profileImageUrl }} style={styles.heroAvatar} />
            ) : (
              <View style={[styles.heroAvatar, styles.heroAvatarFallback]}>
                <Text style={styles.heroAvatarText}>{userInitials}</Text>
              </View>
            )
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.heroHi}>{t('dashboard.title')}</Text>
            <Text style={styles.heroName}>
              {t('dashboard.welcome', { name: user?.firstName || 'User' })}
            </Text>
            <View style={styles.rolePill}>
              <MaterialCommunityIcons name="shield-account" size={13} color="#fff" />
              <Text style={styles.rolePillText}>{role} · {roleInfo}</Text>
            </View>
          </View>
          <Pressable style={styles.logoutButton} onPress={logout} hitSlop={8}>
            <MaterialCommunityIcons name="logout" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>

      {error ? (
        <Card style={styles.errorCard} elevated={false}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      {/* Stat grid */}
      <View style={styles.grid}>
        <StatCard
          compact
          title={t('dashboard.totalPatients')}
          value={dashboard?.patients?.total || 0}
          subtitle={t('dashboard.activePatients', { count: dashboard?.patients?.active || 0 })}
          icon="account-group"
          color={colors.primary}
        />
        <StatCard
          compact
          title={t('dashboard.criticalAlerts')}
          value={dashboard?.alerts?.critical || 0}
          subtitle={t('dashboard.activeAlerts', { count: dashboard?.alerts?.active || 0 })}
          icon="alert"
          color={colors.danger}
        />
        {role === 'ADMIN' ? (
          <>
            <StatCard
              compact
              title={t('dashboard.bedOccupancy')}
              value={`${dashboard?.beds?.occupancyRate || 0}%`}
              subtitle={t('dashboard.occupiedBeds', {
                occupied: dashboard?.beds?.occupied || 0,
                total: dashboard?.beds?.total || 0,
              })}
              icon="bed"
              color={colors.info}
            />
            <StatCard
              compact
              title={t('dashboard.role')}
              value={dashboard?.beds?.available || 0}
              subtitle={t('dashboard.bedOccupancy')}
              icon="bed-empty"
              color={colors.success}
            />
          </>
        ) : (""
        )}
      </View>

      {/* Recent alerts */}
      <Card>
        <SectionHeader
          title={t('dashboard.recentAlerts')}
          right={
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{recentAlerts.length}</Text>
            </View>
          }
        />
        {recentAlerts.length === 0 ? (
          <EmptyState icon="bell-check-outline" title={t('dashboard.noRecentAlerts')} />
        ) : (
          <View style={{ marginTop: spacing.sm }}>
            {recentAlerts.slice(0, 6).map((item, idx) => (
              <View key={item._id}>
                {idx > 0 ? <Divider style={{ marginVertical: spacing.sm }} /> : null}
                <View style={styles.alertRow}>
                  <View
                    style={[styles.alertIcon, { backgroundColor: `${severityColor(item.severity)}1A` }]}
                  >
                    <MaterialCommunityIcons
                      name="alert-circle"
                      size={18}
                      color={severityColor(item.severity)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertText} numberOfLines={2}>
                      {item.message || 'Alert'}
                    </Text>
                    <Text style={styles.alertSub}>
                      {item.patientId?.firstName || ''} {item.patientId?.lastName || ''}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* Assigned patients */}
      <Card>
        <SectionHeader
          title={t('dashboard.assignedPatients')}
          right={
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{patientList.length}</Text>
            </View>
          }
        />
        {patientList.length === 0 ? (
          <EmptyState icon="account-off-outline" title={t('dashboard.noAssignedPatients')} />
        ) : (
          <View style={{ marginTop: spacing.sm }}>
            {patientList.slice(0, 6).map((item, idx) => (
              <View key={item._id}>
                {idx > 0 ? <Divider style={{ marginVertical: spacing.sm }} /> : null}
                <View style={styles.patientRow}>
                  <Avatar
                    name={`${item.firstName || ''} ${item.lastName || ''}`}
                    size={40}
                    color={statusColors[String(item.status || 'STABLE').toUpperCase() as keyof typeof statusColors] || colors.primary}
                  />
                  <Text style={styles.patientName} numberOfLines={1}>
                    {item.firstName} {item.lastName}
                  </Text>
                  <StatusBadge status={item.status} size="sm" />
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadows.primary,
    marginTop: StatusBar.currentHeight || 0,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroAvatarFallback: { alignItems: 'center', justifyContent: 'center' },
  heroAvatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  heroHi: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  heroName: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginTop: spacing.md,
  },
  rolePillText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  errorCard: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '500' },
  countPill: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: { color: colors.textMuted, fontWeight: '700', fontSize: 12 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  alertIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: { ...typography.callout, color: colors.text },
  alertSub: { ...typography.caption, marginTop: 1 },
  patientRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  patientName: { ...typography.bodyStrong, flex: 1 },
});
