/**
 * Thin fetch wrapper for the Tarbiya backend.
 *
 * Auth wiring is intentionally decoupled from AuthContext via a small
 * module-level "session bridge" (`setSessionHandlers` below) rather than
 * importing AuthContext directly here — that would create an import cycle
 * (AuthContext needs this client to call /auth/*, this client would need
 * AuthContext to read the current token). `AuthProvider` calls
 * `setSessionHandlers` once on mount with the real implementations.
 */

import { API_BASE_URL } from './config';
import type { ApiErrorPayload } from '@/types/api';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.error;
    const { error: _error, message: _message, ...details } = payload;
    this.details = details;
  }
}

interface SessionHandlers {
  getAccessToken: () => Promise<string | null>;
  /** Called on a 401 from an authenticated request; returns the new access
   * token on success, or null if the session could not be refreshed (the
   * caller should then treat the user as logged out). */
  refreshAccessToken: () => Promise<string | null>;
  onSessionExpired: () => void;
}

let sessionHandlers: SessionHandlers | null = null;

export function setSessionHandlers(handlers: SessionHandlers): void {
  sessionHandlers = handlers;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Skip attaching an Authorization header entirely — for the public auth
   * endpoints (login/register/refresh) where there is no session yet. */
  auth?: boolean;
  /** Internal — set on the automatic retry after a token refresh, to avoid
   * an infinite refresh loop if the new token is rejected too. */
  _isRetry?: boolean;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: 'unparseable_response', message: text.slice(0, 300) };
  }
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, _isRetry = false } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (auth && sessionHandlers) {
    const token = await sessionHandlers.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return undefined as T;

  const payload = await parseJsonSafe(response);

  if (response.ok) return payload as T;

  const errorPayload: ApiErrorPayload =
    payload && typeof payload === 'object' && 'error' in (payload as object)
      ? (payload as ApiErrorPayload)
      : { error: 'unknown_error', message: `HTTP ${response.status}` };

  // A 401 on an authenticated call is exactly what auth_service.py raises
  // for "missing/malformed/expired/wrong-type JWT" (AuthenticationError,
  // app/domain/exceptions.py) — try ONE silent refresh-and-retry before
  // giving up, never more (`_isRetry` guards against a refresh loop).
  if (response.status === 401 && auth && !_isRetry && sessionHandlers) {
    const newToken = await sessionHandlers.refreshAccessToken();
    if (newToken) {
      return apiFetch<T>(path, { ...options, _isRetry: true });
    }
    sessionHandlers.onSessionExpired();
  }

  throw new ApiError(response.status, errorPayload);
}
