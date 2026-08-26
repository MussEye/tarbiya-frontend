import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { ProviderColors, Spacing } from '@/constants/theme';
import type { PaymentProvider } from '@/types/api';

const PROVIDERS: { id: Exclude<PaymentProvider, 'mock'>; label: string }[] = [
  { id: 'wave', label: 'Wave' },
  { id: 'orange_money', label: 'Orange Money' },
];

export function ProviderSelector({
  value,
  onChange,
}: {
  value: PaymentProvider;
  onChange: (provider: PaymentProvider) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      {PROVIDERS.map((provider) => {
        const selected = value === provider.id;
        const brand = ProviderColors[provider.id];
        return (
          <Pressable
            key={provider.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(provider.id)}
            style={[
              styles.card,
              {
                borderColor: selected ? brand : theme.border,
                backgroundColor: selected ? `${brand}1A` : theme.backgroundElement,
              },
            ]}>
            <View style={[styles.dot, { backgroundColor: brand }]} />
            <ThemedText type="smallBold">{provider.label}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 2,
    borderRadius: Spacing.two,
    padding: Spacing.three,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
