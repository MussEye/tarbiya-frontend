/**
 * Global auth/session state — wraps the whole app (see src/app/_layout.tsx).
 *
 * Wires itself into src/api/client.ts's module-level "session bridge"
 * (`setSessionHandlers`) on mount so every `apiFetch` call can attach the
 * current access token and silently refresh-and-retry on a 401, without any
 * screen/hook needing to pass the token around by hand.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { login as apiLogin, me as apiMe, refresh as apiRefresh, registerGuardian as apiRegisterGuardian } from '@/api/auth';
import { ApiError, setSessionHandlers } from '@/api/client';
import { clearTokens, loadTokens, saveAccessToken, saveTokens } from './tokenStorage';
import type { LoginRequest, MeResponse, RegisterGuardianRequest } from '@/types/api';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  user: MeResponse | null;
  /** Non-null only while `status === 'signedIn'`. */
  role: MeResponse['role'] | null;
  login: (body: LoginRequest) => Promise<void>;
  registerGuardian: (body: RegisterGuardianRequest) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-fetch /v1/auth/me — call after an action that could change the
   * caller's own tenant scope (there are none yet in this app, but this
   * keeps the door open without another round of plumbing). */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<MeResponse | null>(null);

  // Mirrors of the async-persisted tokens, kept in refs so the synchronous
  // parts of the session bridge (getAccessToken) never have to await a
  // storage read on every single API call.
  const accessTokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(null);

  const signOut = useCallback(async () => {
    accessTokenRef.current = null;
    refreshTokenRef.current = null;
    await clearTokens();
    setUser(null);
    setStatus('signedOut');
  }, []);

  const establishSession = useCallback(async (accessToken: string, refreshToken: string) => {
    accessTokenRef.current = accessToken;
    refreshTokenRef.current = refreshToken;
    await saveTokens({ accessToken, refreshToken });
    const profile = await apiMe();
    setUser(profile);
    setStatus('signedIn');
  }, []);

  useEffect(() => {
    setSessionHandlers({
      getAccessToken: async () => accessTokenRef.current,
      refreshAccessToken: async () => {
        const refreshToken = refreshTokenRef.current;
        if (!refreshToken) return null;
        try {
          const { access_token } = await apiRefresh(refreshToken);
          accessTokenRef.current = access_token;
          await saveAccessToken(access_token);
          return access_token;
        } catch {
          // Refresh token itself is invalid/expired/revoked (see
          // auth_service.refresh_access_token) — nothing left to try.
          return null;
        }
      },
      onSessionExpired: () => {
        void signOut();
      },
    });
  }, [signOut]);

  // Bootstrap: restore a persisted session on cold start.
  useEffect(() => {
    (async () => {
      const stored = await loadTokens();
      if (!stored) {
        setStatus('signedOut');
        return;
      }
      accessTokenRef.current = stored.accessToken;
      refreshTokenRef.current = stored.refreshToken;
      try {
        const profile = await apiMe();
        setUser(profile);
        setStatus('signedIn');
      } catch (err) {
        // apiFetch already tried a silent refresh internally on a 401; if
        // we're still here with an error, the session is genuinely gone.
        if (err instanceof ApiError) {
          await signOut();
        } else {
          // Network error on startup (offline, backend down) — don't punt
          // the user to the login screen for a connectivity blip; let them
          // retry from wherever they land instead of destroying the stored
          // session.
          setStatus('signedOut');
        }
      }
    })();
  }, [signOut]);

  const login = useCallback(
    async (body: LoginRequest) => {
      const tokens = await apiLogin(body);
      await establishSession(tokens.access_token, tokens.refresh_token);
    },
    [establishSession]
  );

  const registerGuardian = useCallback(
    async (body: RegisterGuardianRequest) => {
      const tokens = await apiRegisterGuardian(body);
      await establishSession(tokens.access_token, tokens.refresh_token);
    },
    [establishSession]
  );

  const refreshProfile = useCallback(async () => {
    const profile = await apiMe();
    setUser(profile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      role: status === 'signedIn' ? (user?.role ?? null) : null,
      login,
      registerGuardian,
      logout: signOut,
      refreshProfile,
    }),
    [status, user, login, registerGuardian, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
