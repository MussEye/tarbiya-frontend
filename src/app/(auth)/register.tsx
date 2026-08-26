import { useState } from 'react';
import { Link } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { ScreenContainer } from '@/components/screen-container';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/auth/AuthContext';

/**
 * Public self-service signup — mirrors `POST /v1/auth/register` exactly:
 * that route ALWAYS creates a `guardian`-role account (see
 * app/api/v1/auth.py's docstring on the backend). There is deliberately no
 * self-service "register as student" or "register as staff" form here —
 * the backend only allows those via `/v1/auth/register-student` (must be
 * called by the student's own already-authenticated guardian) and
 * `/v1/auth/register-staff` (must be called by the school's own
 * `admin_ecole`). Those two belong on an in-app screen for an
 * already-signed-in principal, not the public auth flow — out of scope for
 * this screen, and noted in the frontend README.
 */
export default function RegisterScreen() {
  const { registerGuardian } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [msisdn, setMsisdn] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await registerGuardian({
        full_name: fullName.trim(),
        email: email.trim(),
        msisdn: msisdn.trim(),
        password,
      });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    fullName.trim().length > 1 &&
    email.trim().length > 3 &&
    msisdn.trim().length >= 9 &&
    password.length >= 8 &&
    !submitting;

  return (
    <ScreenContainer>
      <ThemedText type="title">Créer un compte</ThemedText>
      <ThemedText type="subtitle" themeColor="textSecondary">
        Compte parent — vous pourrez ensuite inscrire vos enfants
      </ThemedText>

      <Card>
        <TextField label="Nom complet" value={fullName} onChangeText={setFullName} placeholder="Aïssatou Diop" />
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
          label="Téléphone (WhatsApp/Wave/Orange Money)"
          value={msisdn}
          onChangeText={setMsisdn}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          placeholder="+221771234567"
        />
        <TextField
          label="Mot de passe (8 caractères min.)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="newPassword"
          placeholder="••••••••"
        />

        <ErrorBanner error={error} />

        <Button label="Créer mon compte" onPress={handleSubmit} disabled={!canSubmit} loading={submitting} />
      </Card>

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Déjà un compte ?{' '}
        <Link href="/(auth)/login">
          <ThemedText type="linkPrimary">Se connecter</ThemedText>
        </Link>
      </ThemedText>
    </ScreenContainer>
  );
}
