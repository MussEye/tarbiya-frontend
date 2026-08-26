import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from './themed-view';
import { Spacing, MaxContentWidth } from '@/constants/theme';

interface ScreenContainerProps extends ViewProps {
  /** Set false for a screen that manages its own scrolling (e.g. a
   * FlatList-heavy dashboard) to avoid nesting two scroll views. */
  scrollable?: boolean;
}

/** Shared page shell: safe-area, centered max-width column (so the web/PWA
 * build doesn't stretch content edge-to-edge on a desktop-width viewport),
 * consistent horizontal padding. */
export function ScreenContainer({
  children,
  style,
  scrollable = true,
  ...rest
}: ScreenContainerProps) {
  const content = (
    <View style={[styles.inner, style]} {...rest}>
      {children}
    </View>
  );

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {scrollable ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1, alignItems: 'center', width: '100%' },
  scrollContent: { flexGrow: 1, width: '100%', alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    gap: Spacing.four,
  },
});
