import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';
import { ROLE_LABELS } from '@/auth/roles';
import { RoleColors, Spacing } from '@/constants/theme';
import type { Role } from '@/types/api';

export function RoleBadge({ role }: { role: Role }) {
  const color = RoleColors[role];
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: color }]}>
      <ThemedText type="small" style={{ color }}>
        {ROLE_LABELS[role]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.half,
  },
});
