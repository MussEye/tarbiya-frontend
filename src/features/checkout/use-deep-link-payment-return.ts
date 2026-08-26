import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

export interface PaymentReturnParams {
  status?: string;
  operation_id?: string;
  provider?: string;
}

/** The deep link providers should redirect back to once checkout
 * completes — must resolve to a URL Expo Router maps to
 * src/app/payment-callback.tsx. Built from app.json's `scheme` via
 * expo-linking, so it's automatically correct in Expo Go (exp://...), a
 * dev client, a standalone build (tarbiya://...), AND on web (a same-origin
 * https://.../payment-callback URL) without any platform branching here. */
export function buildPaymentReturnUrl(): string {
  return Linking.createURL('/payment-callback');
}

/**
 * Opens a payment provider's checkout URL and resolves once the user is
 * redirected back to this app via `buildPaymentReturnUrl()`.
 *
 * - Web: a provider's checkout page is just another page in the same
 *   browser tab — there is no "leave the app and come back" distinct from
 *   "navigate", so this does a full-page redirect. The promise below never
 *   resolves on web (navigating away unloads the script); the eventual
 *   request for `/payment-callback?...` on return IS the completion,
 *   handled entirely by that route's own screen — this function's caller
 *   does not need to do anything further for web.
 * - Native: `expo-web-browser`'s `openAuthSessionAsync` is the standard
 *   Expo primitive for exactly this "redirect out, come back via deep
 *   link" shape (normally used for OAuth; Wave/Orange Money's own
 *   redirect-based checkout has the identical shape). It opens a managed
 *   browser tab and resolves as soon as the OS hands control back via the
 *   registered scheme — the caller still has to navigate to
 *   /payment-callback itself with the parsed params, since
 *   openAuthSessionAsync intercepts the redirect rather than letting Expo
 *   Router's own deep-link handling see it.
 */
export async function openCheckoutAndAwaitReturn(
  checkoutUrl: string
): Promise<PaymentReturnParams | null> {
  if (Platform.OS === 'web') {
    window.location.href = checkoutUrl;
    return null;
  }

  const returnUrl = buildPaymentReturnUrl();
  const result = await WebBrowser.openAuthSessionAsync(checkoutUrl, returnUrl);
  if (result.type !== 'success' || !result.url) return null;

  const parsed = Linking.parse(result.url);
  const q = parsed.queryParams ?? {};
  return {
    status: typeof q.status === 'string' ? q.status : undefined,
    operation_id: typeof q.operation_id === 'string' ? q.operation_id : undefined,
    provider: typeof q.provider === 'string' ? q.provider : undefined,
  };
}
