import { useMemo } from 'react';
import { FlatList, View } from 'react-native';

import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { LoadingView } from '@/components/loading-view';
import { ThemedText } from '@/components/themed-text';
import { listStudents } from '@/api/students';
import { useAsync } from '@/hooks/use-async';
import { Spacing } from '@/constants/theme';
import type { MeResponse } from '@/types/api';

export function AdminDashboard({
  user: _user,
  platformWide = false,
}: {
  user: MeResponse | null;
  /** true for a super_admin caller: GET /v1/students then returns every
   * student across every school (see app/services/student_service.py's
   * SUPER_ADMIN branch), not just the caller's own school — this only
   * changes the heading copy below, the data-fetching call is identical
   * either way (the backend decides scope, not this component). */
  platformWide?: boolean;
}) {
  const { data: students, error, loading, reload } = useAsync(() => listStudents(), []);

  const byGrade = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students ?? []) {
      counts.set(s.grade_track, (counts.get(s.grade_track) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [students]);

  return (
    <>
      <ThemedText type="title">
        {platformWide
          ? 'Vue plateforme (tous les établissements)'
          : 'Vue d’ensemble de l’établissement'}
      </ThemedText>

      <ErrorBanner error={error} />

      {loading ? (
        <LoadingView />
      ) : (
        <>
          <Card>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Effectif total
            </ThemedText>
            <ThemedText type="subtitle">{students?.length ?? 0} élève(s)</ThemedText>
            {byGrade.length > 0 ? (
              <View style={{ gap: Spacing.one, marginTop: Spacing.two }}>
                {byGrade.map(([grade, count]) => (
                  <View key={grade} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <ThemedText type="small">{grade}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {count}
                    </ThemedText>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>

          <ThemedText type="subtitle">Élèves</ThemedText>
          <FlatList
            data={students ?? []}
            keyExtractor={(item) => item.student_id}
            scrollEnabled={false}
            onRefresh={reload}
            refreshing={loading}
            ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
            ListEmptyComponent={
              <Card>
                <ThemedText themeColor="textSecondary">Aucun élève trouvé.</ThemedText>
              </Card>
            }
            renderItem={({ item }) => (
              <Card>
                <ThemedText type="smallBold">
                  {item.first_name} {item.last_name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {item.grade_track}
                </ThemedText>
              </Card>
            )}
          />
        </>
      )}
    </>
  );
}
