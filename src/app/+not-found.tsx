import { Link, Stack } from 'expo-router';

import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Page introuvable' }} />
      <ScreenContainer>
        <ThemedText type="title">Page introuvable</ThemedText>
        <Link href="/">
          <ThemedText type="linkPrimary">Retour à l&rsquo;accueil</ThemedText>
        </Link>
      </ScreenContainer>
    </>
  );
}
