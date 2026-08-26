/**
 * TypeScript mirrors of the Tarbiya backend's HTTP contracts
 * (tarbiya/app/api/v1/*.py). Kept in one file, deliberately close to the
 * Pydantic models they mirror, so a backend contract change is easy to spot
 * as a diff in both places at once.
 */

// --- Roles / tenancy (mirrors app/domain/tenancy.py) ------------------------

export type Role =
  | 'admin_ecole'
  | 'professeur'
  | 'censeur'
  | 'guardian'
  | 'student'
  // Platform-level test/ops operator — never school/guardian/student
  // anchored (TenantKind 'platform' below). Bypasses the subscription
  // paywall and cross-tenant read restrictions everywhere on the backend
  // (see app/domain/tenancy.py's Role.SUPER_ADMIN docstring).
  | 'super_admin';

export type TenantKind = 'b2c' | 'b2b' | 'platform' | 'unauthenticated';

// --- Auth (mirrors app/api/v1/auth.py) --------------------------------------

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AccessTokenOnly {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface MeResponse {
  user_id: string | null;
  role: Role | null;
  kind: TenantKind;
  school_id: string | null;
  guardian_id: string | null;
  student_id: string | null;
}

export interface RegisterGuardianRequest {
  email: string;
  password: string;
  full_name: string;
  msisdn: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

// --- Tutor (mirrors app/api/v1/tutor.py) ------------------------------------

export interface TutorRequest {
  grade_track: string;
  discipline: string;
  competency_code: string;
  can_do_statement: string;
  mastery_estimate?: number;
  exam_type?: string;
  days_to_exam?: number;
  student_prompt: string;
  /** Required by the backend (app/api/v1/tutor.py) so it can resolve whose
   * subscription_tier gates the request (app/services/subscription_service.py)
   * — a `student` sends their own id, a `guardian` an owned child's id, and
   * a `super_admin` may send anything (its bypass never even parses this). */
  student_id: string;
}

/** One entry of the Tutor's own `checkable_claims` (app/agents/prompts.py's
 * TUTOR_SYSTEM format) — `python_check` is what sandbox/executor.py runs
 * under AST-allowlist + bwrap + rlimit containment before the Critic ever
 * sees the result. */
export interface CheckableClaim {
  type: string;
  statement: string;
  python_check: string;
}

export interface TutorDrill {
  prompt: string;
  expected_answer: string;
  difficulty: number;
}

/** The Tutor agent's generated JSON (app/agents/prompts.py's TUTOR_SYSTEM
 * "FORMAT" block) — this is what `TutorResponse.content` holds once the
 * Critic has PASSed it. Declared `Partial` because a REJECTed/fallback
 * response (`ok: false`) may carry the LAST attempted payload, which isn't
 * guaranteed to have every field populated. */
export type TutorPayload = Partial<{
  explanation: string;
  worked_example: string;
  drills: TutorDrill[];
  checkable_claims: CheckableClaim[];
}>;

export interface TutorResponse {
  ok: boolean;
  verdict: string;
  attempts: number;
  fallback_used: boolean;
  content: TutorPayload | null;
}

// --- Billing / payments (mirrors app/services/billing_service.py) ----------
//
// IMPORTANT: `app/api/v1/webhooks.py` only RECEIVES provider callbacks — the
// backend does not (yet) expose an endpoint that *creates* a checkout
// session/URL for a client to open (see CLAUDE.md §0 item 3: provisioning
// isn't wired). `POST /v1/billing/checkout` below is therefore a contract
// this frontend expects but the backend does not implement yet — every call
// site is annotated with this same note. Point EXPO_PUBLIC_API_URL at a
// backend that implements it, or extend billing_service.py to add it.

export type PaymentProvider = 'wave' | 'orange_money' | 'mock';

export type SubscriptionTier = 'decouverte' | 'eleve' | 'famille' | 'prepa';

export interface CheckoutSessionRequest {
  provider: PaymentProvider;
  tier: SubscriptionTier;
  /** Deep link the provider should redirect back to once payment completes —
   * see src/features/checkout/useDeepLinkPaymentReturn.ts. */
  return_url: string;
}

export interface CheckoutSessionResponse {
  checkout_url: string;
  operation_id: string;
}

export interface PaymentStatusResponse {
  operation_id: string;
  status: 'pending' | 'success' | 'failed';
  provider: PaymentProvider;
}

// --- Generic error envelope (mirrors app/domain/exceptions.py) -------------

export interface ApiErrorPayload {
  error: string;
  message: string;
  [key: string]: unknown;
}
