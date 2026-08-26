import { useState } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { RoleBadge } from '@/components/role-badge';
import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/auth/AuthContext';

export default function ProfileScreen() {
  const { user, role, logout } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setError(null);
    setLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      setError(err);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <ScreenContainer>
      <ThemedText type="title">Profil</ThemedText>

      <Card>
        {role ? <RoleBadge role={role} /> : null}
        <ThemedText type="small" themeColor="textSecondary">
          user_id : {user?.user_id ?? '—'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Portée du compte (kind) : {user?.kind ?? '—'}
        </ThemedText>
        {user?.school_id ? (
          <ThemedText type="small" themeColor="textSecondary">
            school_id : {user.school_id}
          </ThemedText>
        ) : null}
      </Card>

      <ErrorBanner error={error} />

      <Button label="Se déconnecter" variant="danger" onPress={handleLogout} loading={loggingOut} />
    </ScreenContainer>
  );
}
