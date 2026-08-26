/**
 * Billing / payment checkout.
 *
 * IMPORTANT — backend contract gap: `app/api/v1/webhooks.py` on the backend
 * only RECEIVES provider callbacks (Wave/Orange Money POST to
 * `/webhooks/{provider}`); there is no endpoint yet that a CLIENT calls to
 * *create* a checkout session/URL, and no status-polling endpoint either
 * (see tarbiya/CLAUDE.md §0 item 3 — provisioning isn't wired past
 * `persist-before-provision`). The two calls below
 * (`createCheckoutSession`/`getPaymentStatus`) are written against the
 * contract this screen NEEDS, as the natural REST extension of
 * `app/services/billing_service.py`'s existing `PAYMENT_ADAPTERS` registry:
 *
 *   POST /v1/billing/checkout       { provider, tier, return_url } -> { checkout_url, operation_id }
 *   GET  /v1/billing/status/{operation_id}                        -> { operation_id, status, provider }
 *
 * Until the backend implements them, both calls will 404. For local UI
 * development/demo without a live backend, set
 * `EXPO_PUBLIC_ENABLE_MOCK_CHECKOUT=1` (mirrors the backend's own opt-in,
 * off-by-default `ENABLE_MOCK_PAYMENT_PROVIDER` convention) to fabricate a
 * fake session client-side instead of calling the network — NEVER enable
 * this in a production build.
 */

import { apiFetch } from './client';
import type { CheckoutSessionRequest, CheckoutSessionResponse, PaymentStatusResponse } from '@/types/api';

const MOCK_CHECKOUT_ENABLED = process.env.EXPO_PUBLIC_ENABLE_MOCK_CHECKOUT === '1';

export async function createCheckoutSession(
  req: CheckoutSessionRequest
): Promise<CheckoutSessionResponse> {
  if (MOCK_CHECKOUT_ENABLED) {
    return mockCreateCheckoutSession(req);
  }
  return apiFetch<CheckoutSessionResponse>('/v1/billing/checkout', { method: 'POST', body: req });
}

export async function getPaymentStatus(operationId: string): Promise<PaymentStatusResponse> {
  if (MOCK_CHECKOUT_ENABLED) {
    return mockGetPaymentStatus(operationId);
  }
  return apiFetch<PaymentStatusResponse>(`/v1/billing/status/${encodeURIComponent(operationId)}`, {
    method: 'GET',
  });
}

// --- dev-only mock, never used unless EXPO_PUBLIC_ENABLE_MOCK_CHECKOUT=1 ---

function randomMockId(): string {
  // Not cryptographically secure — fine for a dev-only mock label, never
  // used as a real operation_id (the backend/adapters generate those).
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function mockCreateCheckoutSession(
  req: CheckoutSessionRequest
): Promise<CheckoutSessionResponse> {
  const operationId = `mock-${randomMockId()}`;
  // Round-trips straight to the app's own deep link with a "success" query
  // string — good enough to exercise useDeepLinkPaymentReturn end to end
  // without a real Wave/Orange Money sandbox account.
  const checkoutUrl = `${req.return_url}${req.return_url.includes('?') ? '&' : '?'}status=success&operation_id=${operationId}&provider=${req.provider}`;
  return { checkout_url: checkoutUrl, operation_id: operationId };
}

async function mockGetPaymentStatus(operationId: string): Promise<PaymentStatusResponse> {
  return { operation_id: operationId, status: 'success', provider: 'mock' };
}
