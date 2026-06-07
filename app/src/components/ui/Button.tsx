import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing, shadows } from '../../theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  iconRight?: keyof typeof MaterialCommunityIcons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle | ViewStyle[];
};

const palette: Record<Variant, { bg: string; fg: string; border?: string; shadow?: boolean }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary, shadow: true },
  secondary: { bg: colors.primarySoft, fg: colors.primaryDark },
  outline: { bg: 'transparent', fg: colors.text, border: colors.borderStrong },
  ghost: { bg: 'transparent', fg: colors.primary },
  danger: { bg: colors.danger, fg: '#fff', shadow: true },
  success: { bg: colors.success, fg: '#fff', shadow: true },
};

const sizing: Record<Size, { padV: number; padH: number; font: number; icon: number }> = {
  sm: { padV: 8, padH: 12, font: 13, icon: 16 },
  md: { padV: 12, padH: 16, font: 15, icon: 18 },
  lg: { padV: 15, padH: 20, font: 16, icon: 20 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading,
  disabled,
  fullWidth,
  style,
}: ButtonProps) {
  const p = palette[variant];
  const s = sizing[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: p.bg,
          paddingVertical: s.padV,
          paddingHorizontal: s.padH,
          borderWidth: p.border ? 1.5 : 0,
          borderColor: p.border,
        },
        p.shadow && !isDisabled ? shadows.sm : null,
        fullWidth && styles.fullWidth,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style as ViewStyle,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? <MaterialCommunityIcons name={icon} size={s.icon} color={p.fg} /> : null}
          <Text style={[styles.label, { color: p.fg, fontSize: s.font }]}>{label}</Text>
          {iconRight ? (
            <MaterialCommunityIcons name={iconRight} size={s.icon} color={p.fg} />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { width: '100%' },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: { fontWeight: '700' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.5 },
});
