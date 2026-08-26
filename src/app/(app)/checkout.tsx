import { useState } from 'react';
import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipSelect } from '@/components/chip-select';
import { ErrorBanner } from '@/components/error-banner';
import { ScreenContainer } from '@/components/screen-container';
import { ThemedText } from '@/components/themed-text';
import { ProviderSelector } from '@/features/checkout/provider-selector';
import { buildPaymentReturnUrl, openCheckoutAndAwaitReturn } from '@/features/checkout/use-deep-link-payment-return';
import { createCheckoutSession } from '@/api/billing';
import { Spacing } from '@/constants/theme';
import type { PaymentProvider, SubscriptionTier } from '@/types/api';

const TIERS: { id: SubscriptionTier; label: string; blurb: string }[] = [
  { id: 'decouverte', label: 'Découverte', blurb: 'Accès limité, gratuit' },
  { id: 'eleve', label: 'Élève', blurb: 'Un élève, accès complet' },
  { id: 'famille', label: 'Famille', blurb: "Plusieurs enfants d'une même famille" },
  { id: 'prepa', label: 'Prépa examen', blurb: 'Intensif, à l’approche du CFEE/BFEM/BAC' },
];

/**
 * Payment checkout screen — tier + provider (Wave/Orange Money) selection,
 * then a redirect-based checkout with deep-link return handling (see
 * src/features/checkout/use-deep-link-payment-return.ts and
 * src/app/payment-callback.tsx).
 *
 * BACKEND GAP (documented in src/api/billing.ts and the frontend README):
 * the backend does not yet expose an endpoint to CREATE a checkout
 * session — only to RECEIVE the provider's webhook once paid
 * (app/api/v1/webhooks.py). This screen is wired against the contract it
 * needs; until the backend implements it, set
 * `EXPO_PUBLIC_ENABLE_MOCK_CHECKOUT=1` to exercise the full UI/deep-link
 * flow against a client-side fake session instead of a live network call.
 */
export default function CheckoutScreen() {
  const [tier, setTier] = useState<SubscriptionTier>('eleve');
  const [provider, setProvider] = useState<PaymentProvider>('wave');
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handlePay() {
    setError(null);
    setSubmitting(true);
    try {
      const session = await createCheckoutSession({
        provider,
        tier,
        return_url: buildPaymentReturnUrl(),
      });
      const returned = await openCheckoutAndAwaitReturn(session.checkout_url);
      // On web, openCheckoutAndAwaitReturn navigates away and never
      // resolves — this branch only ever runs on native, where we must
      // push the callback route ourselves with the parsed params.
      if (returned) {
        router.push({
          pathname: '/payment-callback',
          params: {
            status: returned.status ?? '',
            operation_id: returned.operation_id ?? session.operation_id,
            provider: returned.provider ?? provider,
          },
        });
      }
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer>
      <ThemedText type="title">Paiement</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Choisissez une formule et un moyen de paiement mobile.
      </ThemedText>

      <Card>
        <ThemedText type="smallBold">Formule</ThemedText>
        <ChipSelect
          label=""
          options={TIERS.map((t) => t.id)}
          value={tier}
          onChange={setTier}
          getLabel={(id) => TIERS.find((t) => t.id === id)?.label ?? id}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {TIERS.find((t) => t.id === tier)?.blurb}
        </ThemedText>
      </Card>

      <Card>
        <ThemedText type="smallBold">Moyen de paiement</ThemedText>
        <ProviderSelector value={provider} onChange={setProvider} />
      </Card>

      <ErrorBanner error={error} />

      <Button label={`Payer avec ${provider === 'wave' ? 'Wave' : 'Orange Money'}`} onPress={handlePay} loading={submitting} />

      <ThemedText type="small" themeColor="muted" style={{ textAlign: 'center', marginTop: Spacing.two }}>
        Vous serez redirigé vers {provider === 'wave' ? 'Wave' : 'Orange Money'} pour finaliser le
        paiement, puis renvoyé automatiquement vers l&rsquo;application.
      </ThemedText>
    </ScreenContainer>
  );
}
