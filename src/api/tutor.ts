import { apiFetch } from './client';
import type { TutorRequest, TutorResponse } from '@/types/api';

/** POST /v1/tutor/generate — requires an authenticated `student`,
 * `guardian`, or `super_admin` principal (app/api/v1/tutor.py); the
 * Authorization header is attached automatically by apiFetch. A
 * non-super_admin caller without an active subscription for `student_id`
 * gets a 402 `subscription_required` ApiError (see
 * app/services/subscription_service.py) — never a super_admin caller,
 * whose backend bypass is unconditional. */
export function generateTutorResponse(body: TutorRequest): Promise<TutorResponse> {
  return apiFetch<TutorResponse>('/v1/tutor/generate', { method: 'POST', body });
}
