import type { Role } from '@/types/api';

/** French display label per backend role (app/domain/tenancy.py's `Role`
 * StrEnum) — the source of truth for the enum values themselves stays the
 * backend; this is presentation only. */
export const ROLE_LABELS: Record<Role, string> = {
  student: 'Élève',
  professeur: 'Enseignant',
  censeur: 'Censeur',
  admin_ecole: 'Administrateur',
  guardian: 'Parent',
  super_admin: 'Super Admin (test)',
};

/** The three dashboard "families" this frontend was asked to build
 * (Élève / Enseignant / Admin). `professeur` and `censeur` are both school
 * staff and share the teacher-facing dashboard; `guardian` (a real backend
 * role, RBAC-wise a B2C parent account) falls back to its own minimal
 * placeholder rather than crashing — it's not one of the three requested
 * dashboards, but a role the backend can legitimately hand back from
 * /v1/auth/me, and a router with no case for it would be a bug.
 * `super_admin` reuses 'admin': a platform operator has no single school to
 * be "the admin of", but AdminDashboard's student listing is already
 * platform-wide for it server-side (GET /v1/students — see
 * app/services/student_service.py's SUPER_ADMIN branch), so it is the right
 * shape of screen, just wider in scope (see AdminDashboard's
 * `platformWide` prop). */
export type DashboardKind = 'student' | 'teacher' | 'admin' | 'guardian';

export function dashboardKindForRole(role: Role | null): DashboardKind {
  switch (role) {
    case 'student':
      return 'student';
    case 'professeur':
    case 'censeur':
      return 'teacher';
    case 'admin_ecole':
    case 'super_admin':
      return 'admin';
    case 'guardian':
      return 'guardian';
    default:
      return 'student';
  }
}

/** Whether `role` must NEVER see a subscription/paywall banner or payment
 * block screen and must have direct access to every tab (Tuteur IA
 * included) for testing — the frontend mirror of the backend's
 * unconditional SUPER_ADMIN bypass (app/services/subscription_service.py).
 * Deliberately NOT extended to `admin_ecole` here: unlike SUPER_ADMIN, an
 * admin_ecole account's bypass is a backend dev/test opt-in
 * (TARBIYA_DEV_ADMIN_TUTOR_BYPASS) the frontend has no reliable way to know
 * is enabled, so its tab visibility stays conservative (hidden by default)
 * rather than showing a tab that may 403 on every action. */
export function isSuperAdmin(role: Role | null): boolean {
  return role === 'super_admin';
}
