import { ScreenContainer } from '@/components/screen-container';
import { RoleBadge } from '@/components/role-badge';
import { AdminDashboard } from '@/features/dashboard/admin-dashboard';
import { GuardianDashboard } from '@/features/dashboard/guardian-dashboard';
import { StudentDashboard } from '@/features/dashboard/student-dashboard';
import { TeacherDashboard } from '@/features/dashboard/teacher-dashboard';
import { dashboardKindForRole, isSuperAdmin } from '@/auth/roles';
import { useAuth } from '@/auth/AuthContext';

/** Renders one of four role-specific dashboards. The role itself is
 * whatever `GET /v1/auth/me` returned at login (app/api/v1/auth.py) — this
 * screen only decides which component to show, it never re-derives or
 * trusts a client-side notion of role for anything security-sensitive
 * (every backend call is re-checked server-side regardless). */
export default function DashboardScreen() {
  const { user, role } = useAuth();
  const kind = dashboardKindForRole(role);

  return (
    <ScreenContainer>
      {role ? <RoleBadge role={role} /> : null}
      {kind === 'student' && <StudentDashboard user={user} />}
      {kind === 'teacher' && <TeacherDashboard user={user} />}
      {kind === 'admin' && <AdminDashboard user={user} platformWide={isSuperAdmin(role)} />}
      {kind === 'guardian' && <GuardianDashboard user={user} />}
    </ScreenContainer>
  );
}
