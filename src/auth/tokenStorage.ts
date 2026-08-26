/**
 * JWT persistence — `expo-secure-store` (iOS Keychain / Android Keystore) on
 * native, since that's the whole point of using it: tokens never sit in
 * plain storage. `expo-secure-store` throws on web (there is no
 * OS-level secure enclave a browser tab can reach), so web falls back to
 * `localStorage` — NOT equally secure (any XSS on the page can read it),
 * but the standard, honest trade-off for a browser-based session; it is not
 * pretending to be Keychain-grade. This is documented here rather than
 * silently swallowed so nobody mistakes web storage for the native
 * guarantee.
 */

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'tarbiya_access_token';
const REFRESH_TOKEN_KEY = 'tarbiya_refresh_token';

interface TokenStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const secureNativeStore: TokenStore = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

/** `localStorage` is synchronous but we keep the async interface so callers
 * never need to branch on platform themselves. */
const webStore: TokenStore = {
  getItem: async (key) => {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      // Private-browsing modes / disabled storage — degrade to "no session"
      // rather than crashing the app.
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Swallow: worst case the user is asked to log in again next reload.
    }
  },
  removeItem: async (key) => {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      // no-op
    }
  },
};

const store: TokenStore = Platform.OS === 'web' ? webStore : secureNativeStore;

export interface StoredTokenPair {
  accessToken: string;
  refreshToken: string;
}

export async function saveTokens(pair: StoredTokenPair): Promise<void> {
  await Promise.all([
    store.setItem(ACCESS_TOKEN_KEY, pair.accessToken),
    store.setItem(REFRESH_TOKEN_KEY, pair.refreshToken),
  ]);
}

export async function saveAccessToken(accessToken: string): Promise<void> {
  await store.setItem(ACCESS_TOKEN_KEY, accessToken);
}

export async function loadTokens(): Promise<StoredTokenPair | null> {
  const [accessToken, refreshToken] = await Promise.all([
    store.getItem(ACCESS_TOKEN_KEY),
    store.getItem(REFRESH_TOKEN_KEY),
  ]);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export async function clearTokens(): Promise<void> {
  await Promise.all([store.removeItem(ACCESS_TOKEN_KEY), store.removeItem(REFRESH_TOKEN_KEY)]);
}
