import { useState } from 'react';
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { Button, Input } from '../components/ui';
import { api, API_BASE_URL } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useI18n } from '../i18n/useI18n';

// Nurse / healthcare background. Swap this URL (or replace with a local
// require('../../assets/nurse.jpg')) to use your own image.
const NURSE_BG = {
  uri: 'https://t3.ftcdn.net/jpg/00/87/64/42/360_F_87644204_fI8iguzvcfrqA26FcEhSapzYkl21Ft7k.jpghttps://as1.ftcdn.net/v2/jpg/06/51/62/88/1000_F_651628850_TntLBTR3VQxmanADuUHO0huQ5B0uvK9u.jpg',
};

export function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const { language, toggleLanguage, t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/auth/login', { email, password });
      const user = response.data?.data?.user;
      const token = response.data?.data?.tokens?.accessToken;
      if (!user || !token) throw new Error(t('login.invalidResponse'));

      login({
        user: {
          id: user._id || user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
        accessToken: token,
      });
    } catch (err: any) {
      const status = err?.response?.status;
      const message = err?.response?.data?.error?.message || err?.message;
      setError(`${t('login.failed')} ${status ? `(HTTP ${status})` : ''} ${message || ''}`.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground source={NURSE_BG} style={styles.root} resizeMode="cover">
      {/* Brand-tinted overlay keeps the photo visible but the form readable */}
      <View style={styles.overlay} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable style={styles.langSwitch} onPress={toggleLanguage}>
            <MaterialCommunityIcons name="web" size={14} color="#fff" />
            <Text style={styles.langText}>{language.toUpperCase()}</Text>
          </Pressable>

          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <MaterialCommunityIcons name="heart-pulse" size={34} color="#fff" />
            </View>
            <Text style={styles.brandName}>VitSensor</Text>
            <Text style={styles.brandTagline}>{t('login.subtitle')}</Text>
          </View>

          {/* Form card (unchanged) */}
          <View style={styles.card}>

            <Input
              label={t('login.emailPlaceholder')}
              icon="email-outline"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="name@hospital.com"
            />
            <Input
              label={t('login.passwordPlaceholder')}
              icon="lock-outline"
              value={password}
              onChangeText={setPassword}
              isPassword
              placeholder="********"
            />

            {error ? (
              <View style={styles.errorBox}>
                <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Button
              label={t('login.signIn')}
              onPress={onSubmit}
              loading={loading}
              fullWidth
              size="lg"
              icon="login"
              style={{ marginTop: spacing.xs }}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primaryDeep },
  flex: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 32, 78, 0.72)',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    paddingTop: 96,
    paddingBottom: spacing.huge,
  },
  langSwitch: {
    position: 'absolute',
    top: 52,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  langText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  brand: { alignItems: 'center', marginBottom: spacing.xl },
  brandMark: {
    width: 76,
    height: 76,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  brandName: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  brandTagline: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...shadows.lg,
  },
  cardTitle: {
    ...typography.h2,
    marginBottom: spacing.xs,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '500', flex: 1 },
  apiHint: {
    textAlign: 'center',
    marginTop: spacing.lg,
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
});
