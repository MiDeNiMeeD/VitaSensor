import { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, spacing, shadows } from '../../theme';

type CardProps = PropsWithChildren<{
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  padded?: boolean;
  elevated?: boolean;
  accentColor?: string;
}>;

export function Card({
  children,
  style,
  onPress,
  padded = true,
  elevated = true,
  accentColor,
}: CardProps) {
  const content = (
    <View
      style={[
        styles.card,
        padded && styles.padded,
        elevated ? shadows.md : shadows.none,
        accentColor ? { borderLeftWidth: 4, borderLeftColor: accentColor } : null,
        style as ViewStyle,
      ]}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => (pressed ? styles.pressed : null)}>
        {content}
      </Pressable>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: {
    padding: spacing.lg,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
});
