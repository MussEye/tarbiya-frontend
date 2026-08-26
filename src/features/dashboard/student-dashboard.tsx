import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { LoadingView } from '@/components/loading-view';
import { ThemedText } from '@/components/themed-text';
import { getStudent } from '@/api/students';
import { useAsync } from '@/hooks/use-async';
import type { MeResponse } from '@/types/api';

export function StudentDashboard({ user }: { user: MeResponse | null }) {
  const studentId = user?.student_id ?? null;

  const { data: student, error, loading } = useAsync(
    () => (studentId ? getStudent(studentId) : Promise.resolve(null)),
    [studentId]
  );

  if (loading) return <LoadingView label="Chargement de votre profil..." />;

  return (
    <>
      <ThemedText type="title">Bonjour{student ? ` ${student.first_name}` : ''} 👋</ThemedText>

      <ErrorBanner error={error} />

      {student ? (
        <Card>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Niveau
          </ThemedText>
          <ThemedText type="subtitle">{student.grade_track}</ThemedText>
        </Card>
      ) : null}

      <Card>
        <ThemedText type="subtitle">Prêt à réviser ?</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Lancez une session avec le Tuteur IA pour travailler une compétence du programme APC.
        </ThemedText>
        <Button label="Ouvrir le Tuteur IA" onPress={() => router.push('/(app)/tutor')} />
      </Card>

      <Card>
        <ThemedText type="subtitle">Mon abonnement</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Gérez votre abonnement et vos paiements (Wave / Orange Money).
        </ThemedText>
        <Button
          label="Voir les options de paiement"
          variant="secondary"
          onPress={() => router.push('/(app)/checkout')}
        />
      </Card>
    </>
  );
}
