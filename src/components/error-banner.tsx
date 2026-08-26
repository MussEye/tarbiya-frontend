import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { ApiError } from '@/api/client';

/** Renders a human-readable message for any thrown error, with a small
 * special case for ApiError so a backend TarbiyaError's `message` (already
 * safe/user-facing per app/domain/exceptions.py's design) is shown as-is
 * instead of a generic fallback. */
export function ErrorBanner({ error }: { error: unknown }) {
  const theme = useTheme();
  if (!error) return null;

  const message =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'Une erreur inattendue est survenue.';

  return (
    <View style={[styles.banner, { backgroundColor: theme.backgroundElement, borderColor: theme.danger }]}>
      <ThemedText type="small" themeColor="danger">
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
});
