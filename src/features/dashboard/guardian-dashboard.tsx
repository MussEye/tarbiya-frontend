import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import type { MeResponse } from '@/types/api';

/**
 * `guardian` is a real backend role (app/domain/tenancy.py) but wasn't one
 * of the three dashboards asked for (Élève/Enseignant/Admin) — this is a
 * minimal fallback so routing never crashes for it, not a fully-featured
 * screen. A proper parent dashboard would list the guardian's own children,
 * but the backend has no "list my children" endpoint yet (only
 * `GET /v1/students/{id}` for a single, already-known student_id, and
 * `GET /v1/students` which is staff-only) — documented in the frontend
 * README as a real gap, not silently worked around.
 */
export function GuardianDashboard({ user }: { user: MeResponse | null }) {
  return (
    <>
      <ThemedText type="title">Espace parent</ThemedText>

      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          La liste de vos enfants n&rsquo;est pas encore disponible ici — le backend n&rsquo;expose pas
          encore d&rsquo;endpoint « mes enfants » (voir le README du frontend). Une fois le compte de
          votre enfant créé, il peut se connecter avec ses propres identifiants.
        </ThemedText>
      </Card>

      <Card>
        <ThemedText type="subtitle">Mon compte</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          guardian_id : {user?.guardian_id ?? '—'}
        </ThemedText>
        <Button
          label="Gérer les paiements"
          variant="secondary"
          onPress={() => router.push('/(app)/checkout')}
        />
      </Card>
    </>
  );
}
