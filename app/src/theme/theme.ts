import { Platform, TextStyle, ViewStyle } from 'react-native';
import { colors } from './colors';

// 4px-based spacing scale
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
} as const;

// Reusable text presets
export const typography: Record<string, TextStyle> = {
  display: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  h2: { fontSize: 19, fontWeight: '700', color: colors.text },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, fontWeight: '500', color: colors.textSecondary },
  bodyStrong: { fontSize: 15, fontWeight: '700', color: colors.text },
  callout: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  caption: { fontSize: 12.5, fontWeight: '500', color: colors.textMuted },
  overline: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSubtle,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  metric: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
};

// Soft, layered shadows (iOS shadow + Android elevation)
const shadowFor = (
  elevation: number,
  opacity: number,
  radiusValue: number,
  offsetY: number,
): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.shadow,
      shadowOpacity: opacity,
      shadowRadius: radiusValue,
      shadowOffset: { width: 0, height: offsetY },
    },
    android: { elevation },
    default: {},
  }) as ViewStyle;

export const shadows = {
  none: {} as ViewStyle,
  sm: shadowFor(2, 0.06, 6, 2),
  md: shadowFor(4, 0.08, 12, 4),
  lg: shadowFor(8, 0.12, 20, 8),
  primary: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.primary,
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
    },
    android: { elevation: 6 },
    default: {},
  }) as ViewStyle,
};

export const layout = {
  screenPadding: spacing.lg,
  cardGap: spacing.md,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
};
