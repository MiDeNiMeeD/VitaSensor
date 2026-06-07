import { ReactNode } from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '../../theme';

// --------------------------------------------------------------------------
// SectionHeader — title + optional action / count on the right
// --------------------------------------------------------------------------
export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={sh.row}>
      <View style={{ flex: 1 }}>
        <Text style={sh.title}>{title}</Text>
        {subtitle ? <Text style={sh.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const sh = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.h3 },
  subtitle: { ...typography.caption, marginTop: 2 },
});

// --------------------------------------------------------------------------
// IconPill — a rounded tinted square holding an icon
// --------------------------------------------------------------------------
export function IconPill({
  icon,
  color = colors.primary,
  bg,
  size = 44,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <View
      style={[
        ip.pill,
        { width: size, height: size, borderRadius: size / 3, backgroundColor: bg || `${color}1A` },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

const ip = StyleSheet.create({
  pill: { alignItems: 'center', justifyContent: 'center' },
});

// --------------------------------------------------------------------------
// Avatar — image when a uri is provided, initials fallback otherwise
// --------------------------------------------------------------------------
export function Avatar({
  name,
  size = 44,
  color = colors.primary,
  uri,
}: {
  name?: string;
  size?: number;
  color?: string;
  uri?: string;
}) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[av.circle, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }
  const initials = (name || 'U')
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View
      style={[
        av.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}1A` },
      ]}
    >
      <Text style={[av.text, { color, fontSize: size * 0.36 }]}>{initials}</Text>
    </View>
  );
}

const av = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '800' },
});

// --------------------------------------------------------------------------
// Divider
// --------------------------------------------------------------------------
export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: 1, backgroundColor: colors.border }, style]} />;
}

// --------------------------------------------------------------------------
// EmptyState
// --------------------------------------------------------------------------
export function EmptyState({
  icon = 'inbox-outline',
  title,
  message,
}: {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  message?: string;
}) {
  return (
    <View style={es.wrap}>
      <View style={es.iconWrap}>
        <MaterialCommunityIcons name={icon} size={30} color={colors.textSubtle} />
      </View>
      <Text style={es.title}>{title}</Text>
      {message ? <Text style={es.message}>{message}</Text> : null}
    </View>
  );
}

const es = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl, gap: spacing.sm },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h3, color: colors.textSecondary },
  message: { ...typography.caption, textAlign: 'center', maxWidth: 260 },
});
