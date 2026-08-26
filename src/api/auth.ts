import { apiFetch } from './client';
import type {
  AccessTokenOnly,
  LoginRequest,
  MeResponse,
  RegisterGuardianRequest,
  TokenPair,
} from '@/types/api';

/** Public B2C signup — always creates a `guardian`-role account (see
 * app/api/v1/auth.py's docstring: there is no public register-as-staff or
 * register-as-student route). */
export function registerGuardian(body: RegisterGuardianRequest): Promise<TokenPair> {
  return apiFetch<TokenPair>('/v1/auth/register', { method: 'POST', body, auth: false });
}

export function login(body: LoginRequest): Promise<TokenPair> {
  return apiFetch<TokenPair>('/v1/auth/login', { method: 'POST', body, auth: false });
}

export function refresh(refreshToken: string): Promise<AccessTokenOnly> {
  return apiFetch<AccessTokenOnly>('/v1/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
    auth: false,
  });
}

export function me(): Promise<MeResponse> {
  return apiFetch<MeResponse>('/v1/auth/me', { method: 'GET' });
}
