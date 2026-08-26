import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';

import { LoadingView } from '@/components/loading-view';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/auth/AuthContext';

/** Authenticated area — guards every screen under (app)/ behind a valid
 * session, and adapts the tab bar to the caller's role (CLAUDE.md-style
 * RBAC on the backend; here it's purely a navigation/UX concern, the real
 * enforcement is server-side on every endpoint). */
export default function AppLayout() {
  const { status, role } = useAuth();
  const theme = useTheme();

  if (status === 'loading') {
    return <LoadingView label="Chargement..." />;
  }
  if (status !== 'signedIn') {
    return <Redirect href="/(auth)/login" />;
  }

  // student/guardian/super_admin principals may call POST /v1/tutor/generate
  // (app/api/v1/tutor.py: STUDENT/GUARDIAN always, SUPER_ADMIN always,
  // ADMIN_ECOLE only behind a backend-only dev flag this frontend cannot
  // observe) — hide the tab for school-staff roles rather than showing a
  // screen that would just 403 on every action. super_admin is included
  // unconditionally: its backend bypass is never gated by any flag.
  const canUseTutor = role === 'student' || role === 'guardian' || role === 'super_admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: Platform.OS !== 'web',
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border },
        headerStyle: { backgroundColor: theme.background },
        headerTitleStyle: { color: theme.text },
      }}>
      <Tabs.Screen name="dashboard" options={{ title: 'Tableau de bord' }} />
      <Tabs.Screen
        name="tutor"
        options={{ title: 'Tuteur IA', href: canUseTutor ? undefined : null }}
      />
      <Tabs.Screen name="checkout" options={{ title: 'Paiement' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
