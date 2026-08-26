import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { LoadingView } from '@/components/loading-view';
import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { getPaymentStatus } from '@/api/billing';
import type { PaymentStatusResponse } from '@/types/api';

/**
 * Deep-link landing screen for a payment provider's redirect — reachable
 * both as an in-app navigation (native, pushed manually by
 * checkout.tsx after `openCheckoutAndAwaitReturn` resolves) and as the
 * literal URL a provider redirects a browser tab to (web, and native when
 * the OS dispatches the scheme directly): app.json's `scheme` + this file's
 * route name is exactly `tarbiya://payment-callback`.
 *
 * Never trusts the redirect's own `status` query param as the final word —
 * a URL is client-controlled and could say anything. It's used only to
 * decide what to show WHILE `GET /v1/billing/status/{operation_id}` (see
 * src/api/billing.ts's documented backend gap) is confirmed against the
 * backend, which is the actual source of truth once it exists.
 */
export default function PaymentCallbackScreen() {
  const params = useLocalSearchParams<{
    status?: string;
    operation_id?: string;
    provider?: string;
  }>();

  const [confirmed, setConfirmed] = useState<PaymentStatusResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!params.operation_id) {
        setLoading(false);
        return;
      }
      try {
        const result = await getPaymentStatus(params.operation_id);
        if (!cancelled) setConfirmed(result);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.operation_id]);

  if (loading) return <LoadingView label="Confirmation du paiement..." />;

  const status = confirmed?.status ?? (params.status as string | undefined);
  const isSuccess = status === 'success';

  return (
    <ScreenContainer scrollable={false}>
      <Card>
        <ThemedText type="title">
          {isSuccess ? '✓ Paiement confirmé' : status === 'pending' ? 'Paiement en attente' : '✗ Paiement échoué'}
        </ThemedText>
        {params.operation_id ? (
          <ThemedText type="small" themeColor="textSecondary">
            Référence : {params.operation_id}
          </ThemedText>
        ) : null}
        {params.provider ? (
          <ThemedText type="small" themeColor="textSecondary">
            Fournisseur : {params.provider === 'wave' ? 'Wave' : 'Orange Money'}
          </ThemedText>
        ) : null}
      </Card>

      <ErrorBanner error={error} />

      <Button label="Retour au tableau de bord" onPress={() => router.replace('/(app)/dashboard')} />
    </ScreenContainer>
  );
}
