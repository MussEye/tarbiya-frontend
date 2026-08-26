import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';

export default function AuthLayout() {
  const { status } = useAuth();

  // An already-signed-in user shouldn't be able to navigate back to
  // /login — send them straight to their dashboard instead.
  if (status === 'signedIn') {
    return <Redirect href="/(app)/dashboard" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
