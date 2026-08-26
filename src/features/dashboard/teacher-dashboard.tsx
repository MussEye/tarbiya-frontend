import { FlatList, View } from 'react-native';

import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { LoadingView } from '@/components/loading-view';
import { ThemedText } from '@/components/themed-text';
import { listStudents } from '@/api/students';
import { useAsync } from '@/hooks/use-async';
import { Spacing } from '@/constants/theme';
import type { MeResponse } from '@/types/api';

export function TeacherDashboard({ user: _user }: { user: MeResponse | null }) {
  const { data: students, error, loading, reload } = useAsync(() => listStudents(), []);

  return (
    <>
      <ThemedText type="title">Mes élèves</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Élèves inscrits dans votre établissement.
      </ThemedText>

      <ErrorBanner error={error} />

      {loading ? (
        <LoadingView />
      ) : (
        <FlatList
          data={students ?? []}
          keyExtractor={(item) => item.student_id}
          scrollEnabled={false}
          onRefresh={reload}
          refreshing={loading}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
          ListEmptyComponent={
            <Card>
              <ThemedText themeColor="textSecondary">Aucun élève trouvé pour votre établissement.</ThemedText>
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
      )}
    </>
  );
}
