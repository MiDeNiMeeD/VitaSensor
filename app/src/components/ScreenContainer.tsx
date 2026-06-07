import { PropsWithChildren, ReactNode } from 'react';
import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { colors, spacing, typography } from '../theme';

type ScreenContainerProps = PropsWithChildren<{
  style?: ViewStyle;
  scroll?: boolean;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}>;

function Header({
  title,
  subtitle,
  headerRight,
}: {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
}) {
  if (!title && !subtitle && !headerRight) return null;
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {headerRight}
    </View>
  );
}

export function ScreenContainer({
  children,
  style,
  scroll = true,
  title,
  subtitle,
  headerRight,
  refreshing,
  onRefresh,
}: ScreenContainerProps) {
  if (!scroll) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header title={title} subtitle={subtitle} headerRight={headerRight} />
        <View style={[styles.flexContent, style]}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, style]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
      >
        <Header title={title} subtitle={subtitle} headerRight={headerRight} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },
  flexContent: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  title: { ...typography.title },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: 2 },
});
