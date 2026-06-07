import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { radius, spacing } from '../../theme';
import { statusColors, statusSoftColors, StatusKey } from '../../theme/colors';

type BadgeProps = {
  label: string;
  color?: string;
  bg?: string;
  style?: ViewStyle;
  dot?: boolean;
  size?: 'sm' | 'md';
};

export function Badge({ label, color, bg, style, dot = false, size = 'md' }: BadgeProps) {
  const fg = color || '#334155';
  const background = bg || '#F1F5F9';
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: background },
        size === 'sm' ? styles.sm : styles.md,
        style,
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: fg }]} /> : null}
      <Text style={[styles.text, { color: fg, fontSize: size === 'sm' ? 10.5 : 12 }]}>
        {label}
      </Text>
    </View>
  );
}

/** Badge that auto-colors itself from a status string (CRITICAL, STABLE, ...) */
export function StatusBadge({ status, size }: { status?: string; size?: 'sm' | 'md' }) {
  const key = String(status || 'STABLE').toUpperCase() as StatusKey;
  const fg = statusColors[key] || statusColors.STABLE;
  const bg = statusSoftColors[key] || statusSoftColors.STABLE;
  return <Badge label={key} color={fg} bg={bg} dot size={size} />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    gap: 5,
  },
  sm: { paddingHorizontal: 8, paddingVertical: 3 },
  md: { paddingHorizontal: 10, paddingVertical: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontWeight: '700', letterSpacing: 0.3 },
});
