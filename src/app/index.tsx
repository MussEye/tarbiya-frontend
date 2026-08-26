import { Redirect } from 'expo-router';

import { LoadingView } from '@/components/loading-view';
import { useAuth } from '@/auth/AuthContext';

/** Entry route — decides between the auth stack and the app stack based on
 * whether a session was restored from storage (see AuthProvider's bootstrap
 * effect). Never renders any real UI itself. */
export default function Index() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <LoadingView label="Chargement..." />;
  }

  return <Redirect href={status === 'signedIn' ? '/(app)/dashboard' : '/(auth)/login'} />;
}
