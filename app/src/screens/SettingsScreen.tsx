import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card, SectionHeader, Avatar, Button, Divider } from '../components/ui';
import { colors, radius, spacing, typography } from '../theme';
import { useI18n } from '../i18n/useI18n';
import { feedback } from '../services/feedback';
import { useAuthStore } from '../store/authStore';
import { StatusBar } from 'react-native';

export function SettingsScreen() {
  const { language, setLanguage, t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const selectLanguage = (nextLanguage: 'en' | 'fr') => {
    if (language === nextLanguage) return;
    setLanguage(nextLanguage);
    feedback.success(t('settings.changed'));
  };

  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User';

  return (
    <ScreenContainer title={t('settings.title')} subtitle={t('settings.subtitle')} style={{ marginTop: StatusBar.currentHeight || 0 }}>
      {/* Profile card */}
      <Card>
        <View style={styles.profileRow}>
          <Avatar name={fullName} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{fullName}</Text>
            <Text style={styles.profileEmail}>{user?.email || '--'}</Text>
          </View>
          <View style={styles.rolePill}>
            <Text style={styles.rolePillText}>{user?.role || 'USER'}</Text>
          </View>
        </View>
      </Card>

      {/* Language */}
      <Card>
        <SectionHeader title={t('settings.languageTitle')} subtitle={t('settings.languageHint')} />
        <View style={styles.languageRow}>
          {(['en', 'fr'] as const).map((lng) => {
            const active = language === lng;
            return (
              <Pressable
                key={lng}
                style={[styles.languageButton, active && styles.languageButtonActive]}
                onPress={() => selectLanguage(lng)}
              >
                <MaterialCommunityIcons
                  name={active ? 'check-circle' : 'circle-outline'}
                  size={18}
                  color={active ? colors.primary : colors.textSubtle}
                />
                <Text style={active ? styles.languageTextActive : styles.languageText}>
                  {lng === 'en' ? t('common.english') : t('common.french')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* About */}
      <Card>
        <SectionHeader title="VitSensor" subtitle="Smart Hospital Monitoring" />
        <Divider style={{ marginVertical: spacing.md }} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutKey}>Version</Text>
          <Text style={styles.aboutVal}>1.0.0</Text>
        </View>
      </Card>

      <Button
        label={t('dashboard.logout')}
        icon="logout"
        variant="danger"
        fullWidth
        size="lg"
        onPress={logout}
        style={{ marginTop: spacing.sm }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  profileName: { ...typography.h3 },
  profileEmail: { ...typography.caption, marginTop: 2 },
  rolePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  rolePillText: { color: colors.primaryDark, fontWeight: '700', fontSize: 11 },
  languageRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  languageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    paddingVertical: spacing.md,
  },
  languageButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  languageText: { color: colors.textSecondary, fontWeight: '600' },
  languageTextActive: { color: colors.primaryDark, fontWeight: '700' },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  aboutKey: { ...typography.callout, color: colors.textMuted },
  aboutVal: { ...typography.bodyStrong },
});
