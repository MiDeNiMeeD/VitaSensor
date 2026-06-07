import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing } from '../theme';

type StatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  color?: string;
  /** Render at half width so two cards sit side-by-side in a wrapping row. */
  compact?: boolean;
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = colors.primary,
  compact,
}: StatCardProps) {
  return (
    <View style={[styles.card, compact && styles.compact]}>
      {icon ? (
        <View style={[styles.iconWrap, { backgroundColor: `${color}15` }]}>
          <MaterialCommunityIcons name={icon} size={22} color={color} />
        </View>
      ) : null}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
    ...shadows.md,
  },
  compact: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 150,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  value: {
    fontSize: 26,
    color: colors.text,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSubtle,
    fontWeight: '500',
  },
});
