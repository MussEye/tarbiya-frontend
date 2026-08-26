/**
 * Single source of truth for the backend base URL. `EXPO_PUBLIC_*` env vars
 * are inlined at build time by Expo/Metro (see .env.example) — never read
 * `process.env` for anything secret here, this file's output ends up in the
 * client bundle on every platform, including web.
 */
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  ''
);

/** Must match app.json's "scheme" — used to build the deep link the payment
 * checkout flow asks providers to redirect back to. */
export const APP_SCHEME = process.env.EXPO_PUBLIC_APP_SCHEME ?? 'tarbiya';
