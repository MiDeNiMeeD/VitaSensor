import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { io, Socket } from 'socket.io-client';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card, Button, EmptyState, Avatar } from '../components/ui';
import { api } from '../services/api';
import { feedback } from '../services/feedback';
import { getSocketUrl } from '../services/socket';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useNotificationStore } from '../store/notificationStore';
import { colors, radius, spacing, typography } from '../theme';
import { StatusBar } from 'react-native';

type NotificationItem = {
  _id?: string;
  id?: string;
  message?: string;
  createdAt?: string;
  assignedAt?: string;
  isRead?: boolean;
  patient?: { _id?: string; firstName?: string; lastName?: string } | null;
};

type AssignmentSocketPayload = {
  notificationId?: string;
  patientId?: string;
  patientName?: string;
  message?: string;
  assignedAt?: string;
};

export function NotificationsScreen() {
  const user = useAuthStore((state) => state.user);
  const language = useLanguageStore((state) => state.language);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);
  const incrementUnread = useNotificationStore((state) => state.incrementUnread);

  const tr = (en: string, fr: string) => (language === 'fr' ? fr : en);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const socketRef = useRef<Socket | null>(null);

  const parseNotificationId = (item: NotificationItem) => item._id || item.id || '';

  const fetchNotifications = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const response = await api.get('/notifications', { params: { limit: 50 } });
      const nextNotifications: NotificationItem[] = response.data?.data?.notifications || [];
      const unreadCount = Number(response.data?.data?.unreadCount || 0);
      setNotifications(nextNotifications);
      setUnreadCount(unreadCount);
    } catch (err: any) {
      feedback.error(
        err?.response?.data?.error?.message ||
          tr('Failed to load notifications', 'Echec du chargement des notifications'),
      );
    } finally {
      if (silent) setRefreshing(false);
      else setLoading(false);
    }
  };

  const markOneAsRead = async (id: string) => {
    if (!id) return;
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((current) =>
        current.map((item) => {
          const currentId = parseNotificationId(item);
          if (currentId !== id) return item;
          return { ...item, isRead: true };
        }),
      );
      const unread = notifications.filter(
        (item) => !item.isRead && parseNotificationId(item) !== id,
      ).length;
      setUnreadCount(unread);
    } catch (err: any) {
      feedback.error(
        err?.response?.data?.error?.message ||
          tr('Failed to mark notification as read', 'Echec de la mise a jour de notification'),
      );
    }
  };

  const markAllAsRead = async () => {
    try {
      setMarkingAll(true);
      await api.patch('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      feedback.success(tr('All notifications marked as read', 'Toutes les notifications sont lues'));
    } catch (err: any) {
      feedback.error(
        err?.response?.data?.error?.message ||
          tr('Failed to mark all notifications', 'Echec de la mise a jour des notifications'),
      );
    } finally {
      setMarkingAll(false);
    }
  };

  useEffect(() => {
    void fetchNotifications(false);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      void fetchNotifications(true);
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const socket = io(getSocketUrl(), {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });
    const subscribe = () => {
      socket.emit('subscribe-user', user.id);
    };
    const onAssignmentCreated = (payload: AssignmentSocketPayload) => {
      const patientSuffix = payload.patientName ? `: ${payload.patientName}` : '';
      const fallbackMessage = tr(
        `You have a new patient assignment${patientSuffix}`,
        `Vous avez une nouvelle affectation patient${patientSuffix}`,
      );
      const nextNotification: NotificationItem = {
        _id: payload.notificationId,
        message: payload.message || fallbackMessage,
        assignedAt: payload.assignedAt || new Date().toISOString(),
        isRead: false,
        patient: payload.patientName
          ? { _id: payload.patientId, firstName: payload.patientName, lastName: '' }
          : null,
      };
      setNotifications((current) => [nextNotification, ...current].slice(0, 50));
      incrementUnread();
    };
    socket.on('connect', subscribe);
    socket.on('assignment:created', onAssignmentCreated);
    socketRef.current = socket;
    return () => {
      socket.emit('unsubscribe-user', user.id);
      socket.off('connect', subscribe);
      socket.off('assignment:created', onAssignmentCreated);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [incrementUnread, language, user?.id]);

  const filteredNotifications = useMemo(() => {
    if (filter === 'UNREAD') return notifications.filter((item) => !item.isRead);
    return notifications;
  }, [notifications, filter]);

  const unreadTotal = notifications.filter((n) => !n.isRead).length;

  return (
    <ScreenContainer
      title={tr('Notifications', 'Notifications')}
      subtitle={tr('Assignments and system updates', 'Affectations et mises a jour systeme')}
      refreshing={refreshing}
      onRefresh={() => void fetchNotifications(true)}
      style={{ marginTop: StatusBar.currentHeight || 0 }}
    >
      <View style={styles.toolbar}>
        <View style={styles.segment}>
          {(['ALL', 'UNREAD'] as const).map((f) => {
            const active = filter === f;
            const label = f === 'ALL' ? tr('All', 'Tous') : tr('Unread', 'Non lus');
            return (
              <Pressable
                key={f}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={active ? styles.segmentTextActive : styles.segmentText}>
                  {label}
                  {f === 'UNREAD' && unreadTotal > 0 ? ` (${unreadTotal})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          label={tr('Mark all read', 'Tout lu')}
          size="sm"
          variant="secondary"
          icon="check-all"
          loading={markingAll}
          onPress={() => void markAllAsRead()}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
      ) : null}

      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) =>
          parseNotificationId(item) || `${item.message || 'notif'}-${item.createdAt || item.assignedAt}`
        }
        scrollEnabled={false}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="bell-outline"
              title={tr('No notifications', 'Aucune notification')}
              message={tr('You are all caught up.', 'Vous etes a jour.')}
            />
          ) : null
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        renderItem={({ item }) => {
          const id = parseNotificationId(item);
          const isRead = Boolean(item.isRead);
          const patientName = item.patient
            ? `${item.patient.firstName || ''} ${item.patient.lastName || ''}`.trim()
            : '';
          const createdAt = item.createdAt || item.assignedAt;
          return (
            <Card padded={false} accentColor={isRead ? undefined : colors.primary}>
              <View style={styles.cardInner}>
                <View style={[styles.iconWrap, !isRead && styles.iconWrapUnread]}>
                  <MaterialCommunityIcons
                    name={isRead ? 'bell-outline' : 'bell-ring'}
                    size={20}
                    color={isRead ? colors.textMuted : colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTopRow}>
                    <Text style={[styles.cardMessage, !isRead && styles.cardMessageUnread]} numberOfLines={2}>
                      {item.message || tr('Notification', 'Notification')}
                    </Text>
                    {!isRead ? <View style={styles.unreadDot} /> : null}
                  </View>
                  {patientName ? (
                    <View style={styles.patientRow}>
                      <Avatar name={patientName} size={20} />
                      <Text style={styles.cardMeta}>{patientName}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.cardTime}>
                    {createdAt ? new Date(createdAt).toLocaleString() : '--'}
                  </Text>
                  {!isRead ? (
                    <Pressable style={styles.markBtn} onPress={() => void markOneAsRead(id)}>
                      <MaterialCommunityIcons name="check" size={14} color={colors.primaryDark} />
                      <Text style={styles.markBtnText}>{tr('Mark as read', 'Marquer comme lu')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </Card>
          );
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    padding: 3,
  },
  segmentBtn: { paddingVertical: 7, paddingHorizontal: 16, borderRadius: radius.full },
  segmentBtnActive: { backgroundColor: colors.surface, ...{} },
  segmentText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  segmentTextActive: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  cardInner: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapUnread: { backgroundColor: colors.primarySoft },
  cardTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  cardMessage: { ...typography.callout, color: colors.textSecondary, flex: 1 },
  cardMessageUnread: { color: colors.text, fontWeight: '700' },
  patientRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  cardMeta: { ...typography.caption, color: colors.textSecondary },
  cardTime: { ...typography.caption, color: colors.textSubtle, marginTop: 4 },
  unreadDot: { width: 9, height: 9, borderRadius: 999, backgroundColor: colors.primary, marginTop: 4 },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    marginTop: spacing.sm,
  },
  markBtnText: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
});
