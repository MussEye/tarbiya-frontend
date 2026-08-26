import { apiFetch } from './client';

/** Mirrors app/api/v1/students.py's `StudentOut`. */
export interface StudentOut {
  student_id: string;
  first_name: string;
  last_name: string;
  grade_track: string;
  school_id: string | null;
  guardian_id: string | null;
}

export function getStudent(studentId: string): Promise<StudentOut> {
  return apiFetch<StudentOut>(`/v1/students/${encodeURIComponent(studentId)}`, { method: 'GET' });
}

/** Staff-only (admin_ecole/professeur/censeur) — the caller's own school's
 * full roster (see app/services/student_service.list_students_for_callers_school:
 * school_id always comes from the caller's tenant, never a query param). */
export function listStudents(): Promise<StudentOut[]> {
  return apiFetch<StudentOut[]>('/v1/students', { method: 'GET' });
}
