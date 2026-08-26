import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipSelect } from '@/components/chip-select';
import { CodeEditor } from '@/components/code-editor';
import { Collapsible } from '@/components/ui/collapsible';
import { ErrorBanner } from '@/components/error-banner';
import { ScreenContainer } from '@/components/screen-container';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { generateTutorResponse } from '@/api/tutor';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { isSuperAdmin } from '@/auth/roles';
import { Spacing } from '@/constants/theme';
import type { TutorResponse } from '@/types/api';

// Placeholder used ONLY for a super_admin caller who hasn't typed a real
// student_id in the advanced section below — the backend's SUPER_ADMIN
// bypass (app/services/subscription_service.py) returns before this value
// is ever parsed or looked up, so any well-formed UUID works as a no-op
// placeholder. Never used for student/guardian callers, whose real
// ownership IS checked server-side.
const SUPER_ADMIN_PLACEHOLDER_STUDENT_ID = '00000000-0000-0000-0000-000000000000';

const DISCIPLINES = [
  'MATHS',
  'PC',
  'SVT',
  'FRANCAIS',
  'ANGLAIS',
  'HG',
  'PHILO',
  'EPS',
  'ARABE',
  'INFO',
  'AUTRE',
] as const;
const EXAM_TYPES = ['CFEE', 'BFEM', 'BAC'] as const;
const GRADE_TRACKS = [
  'CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2',
  '6EME', '5EME', '4EME', '3EME',
  '2NDE', '1ERE', 'TERMINALE',
] as const;

/**
 * AI Tutor screen — POST /v1/tutor/generate (student/guardian, plus
 * super_admin unconditionally — see app/api/v1/tutor.py). A caller without
 * an active subscription for the target student gets a 402
 * `subscription_required`, rendered below as a dedicated "Abonnement
 * requis" card instead of the generic error banner — structurally
 * unreachable for super_admin, whose backend bypass
 * (app/services/subscription_service.py) never lets that error occur. The
 * "code editor" here shows the Tutor's own
 * generated `python_check` assertions for each checkable_claims entry
 * (read-only, CodeEditor's `editable={false}`) — these are exactly the
 * snippets tarbiya/sandbox/executor.py ran under AST-allowlist + bwrap +
 * rlimit containment before the Critic ever saw a verdict (see
 * app/agents/orchestrator.py). Showing them is what makes the
 * generate -> sandbox -> critique loop visible rather than a black box.
 */
export default function TutorScreen() {
  const { user, role } = useAuth();
  const superAdmin = isSuperAdmin(role);
  const isStudentRole = role === 'student';

  const [gradeTrack, setGradeTrack] = useState<(typeof GRADE_TRACKS)[number]>('3EME');
  const [discipline, setDiscipline] = useState<(typeof DISCIPLINES)[number]>('MATHS');
  const [examType, setExamType] = useState<(typeof EXAM_TYPES)[number]>('BFEM');
  const [competencyCode, setCompetencyCode] = useState('');
  const [canDoStatement, setCanDoStatement] = useState('');
  const [daysToExam, setDaysToExam] = useState('60');
  const [masteryEstimate, setMasteryEstimate] = useState('0');
  const [studentPrompt, setStudentPrompt] = useState('');
  // A `student` caller always tests themselves (their own MeResponse already
  // carries their student_id); a `guardian` must type an owned child's id
  // (there is no "list my children" endpoint yet — see guardian-dashboard's
  // docstring); a `super_admin` gets a harmless placeholder by default since
  // its backend bypass never even parses this value (see the constant
  // above), but may still override it to test a REAL student's data.
  const [studentId, setStudentId] = useState(
    user?.student_id ?? (superAdmin ? SUPER_ADMIN_PLACEHOLDER_STUDENT_ID : '')
  );

  const [result, setResult] = useState<TutorResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const response = await generateTutorResponse({
        grade_track: gradeTrack,
        discipline,
        competency_code: competencyCode.trim() || 'NON_SPECIFIE',
        can_do_statement: canDoStatement.trim() || studentPrompt.trim(),
        mastery_estimate: Number(masteryEstimate) || 0,
        exam_type: examType,
        days_to_exam: Number(daysToExam) || 0,
        student_prompt: studentPrompt.trim(),
        student_id: studentId.trim(),
      });
      setResult(response);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    studentPrompt.trim().length > 3 &&
    !submitting &&
    (superAdmin || studentId.trim().length > 0);

  // A SUPER_ADMIN must never see this (its backend bypass makes the 402
  // structurally unreachable), but the check is written on the ERROR
  // itself, not on the role, so it stays correct even if that ever changes.
  const isSubscriptionRequired = error instanceof ApiError && error.code === 'subscription_required';

  return (
    <ScreenContainer>
      <ThemedText type="title">Tuteur IA</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Posez votre question — le Tuteur explique, puis un Critique vérifie chaque affirmation
        numérique dans un bac à sable isolé avant de vous répondre.
      </ThemedText>

      <Card>
        <TextField
          label="Votre question"
          value={studentPrompt}
          onChangeText={setStudentPrompt}
          multiline
          numberOfLines={4}
          placeholder="Comment résoudre une équation du second degré ?"
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />

        <Collapsible title="Contexte pédagogique (avancé)">
          <View style={{ gap: Spacing.three }}>
            <ChipSelect label="Niveau" options={GRADE_TRACKS} value={gradeTrack} onChange={setGradeTrack} />
            <ChipSelect label="Discipline" options={DISCIPLINES} value={discipline} onChange={setDiscipline} />
            <ChipSelect label="Examen visé" options={EXAM_TYPES} value={examType} onChange={setExamType} />
            {!isStudentRole ? (
              <TextField
                label={superAdmin ? "ID de l'élève (optionnel — test)" : "ID de l'élève"}
                value={studentId}
                onChangeText={setStudentId}
                placeholder="uuid de l'élève"
              />
            ) : null}
            <TextField
              label="Code de compétence"
              value={competencyCode}
              onChangeText={setCompetencyCode}
              placeholder="ex: MATH-3E-EQ2"
            />
            <TextField
              label="Capacité visée (can-do statement)"
              value={canDoStatement}
              onChangeText={setCanDoStatement}
              placeholder="Résoudre une équation du second degré à coefficients réels"
            />
            <TextField
              label="Jours avant l'examen"
              value={daysToExam}
              onChangeText={setDaysToExam}
              keyboardType="number-pad"
            />
            <TextField
              label="Maîtrise estimée (0 à 1)"
              value={masteryEstimate}
              onChangeText={setMasteryEstimate}
              keyboardType="decimal-pad"
            />
          </View>
        </Collapsible>

        {isSubscriptionRequired ? (
          <Card>
            <ThemedText type="smallBold" themeColor="warning">
              Abonnement requis
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Le Tuteur IA nécessite un abonnement actif pour cet élève.
            </ThemedText>
            <Button
              label="Voir les offres"
              variant="secondary"
              onPress={() => router.push('/(app)/checkout')}
            />
          </Card>
        ) : (
          <ErrorBanner error={error} />
        )}

        <Button label="Demander au Tuteur" onPress={handleSubmit} disabled={!canSubmit} loading={submitting} />
      </Card>

      {result ? <TutorResult result={result} /> : null}
    </ScreenContainer>
  );
}

function TutorResult({ result }: { result: TutorResponse }) {
  const verdictColor: 'success' | 'danger' = result.verdict === 'PASS' ? 'success' : 'danger';

  return (
    <View style={{ gap: Spacing.three }}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText type="smallBold" themeColor={verdictColor}>
            {result.verdict === 'PASS' ? '✓ Vérifié' : '✗ Rejeté'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {result.attempts} tentative(s)
          </ThemedText>
        </View>
        {result.fallback_used ? (
          <ThemedText type="small" themeColor="warning">
            Réponse de secours utilisée après échecs répétés de vérification.
          </ThemedText>
        ) : null}
      </Card>

      {result.content?.explanation ? (
        <Card>
          <ThemedText type="subtitle">Explication</ThemedText>
          <ThemedText>{result.content.explanation}</ThemedText>
        </Card>
      ) : null}

      {result.content?.worked_example ? (
        <Card>
          <ThemedText type="subtitle">Exemple résolu</ThemedText>
          <ThemedText>{result.content.worked_example}</ThemedText>
        </Card>
      ) : null}

      {result.content?.drills?.length ? (
        <Card>
          <ThemedText type="subtitle">Exercices</ThemedText>
          {result.content.drills.map((drill, i) => (
            <View key={i} style={{ gap: Spacing.half }}>
              <ThemedText type="smallBold">
                {i + 1}. {drill.prompt}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Difficulté {drill.difficulty}
              </ThemedText>
            </View>
          ))}
        </Card>
      ) : null}

      {result.content?.checkable_claims?.length ? (
        <Card>
          <ThemedText type="subtitle">Vérifications numériques (bac à sable)</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Chaque affirmation ci-dessous a été exécutée par le Critique dans un environnement
            isolé avant validation.
          </ThemedText>
          {result.content.checkable_claims.map((claim, i) => (
            <View key={i} style={{ gap: Spacing.one }}>
              <ThemedText type="small">{claim.statement}</ThemedText>
              <CodeEditor value={claim.python_check} editable={false} minLines={1} />
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
