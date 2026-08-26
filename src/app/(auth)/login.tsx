import { useState } from 'react';
import { Link } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { ScreenContainer } from '@/components/screen-container';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/auth/AuthContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      // AuthProvider flips `status` to 'signedIn' on success; the (auth)
      // group's own layout redirects away from here automatically.
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = email.trim().length > 3 && password.length > 0 && !submitting;

  return (
    <ScreenContainer>
      <ThemedText type="title">Tarbiya</ThemedText>
      <ThemedText type="subtitle" themeColor="textSecondary">
        Connectez-vous à votre compte
      </ThemedText>

      <Card>
        <TextField
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="vous@exemple.com"
        />
        <TextField
          label="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          placeholder="••••••••"
        />

        <ErrorBanner error={error} />

        <Button label="Se connecter" onPress={handleSubmit} disabled={!canSubmit} loading={submitting} />
      </Card>

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Pas encore de compte ?{' '}
        <Link href="/(auth)/register">
          <ThemedText type="linkPrimary">Créer un compte parent</ThemedText>
        </Link>
      </ThemedText>
    </ScreenContainer>
  );
}
