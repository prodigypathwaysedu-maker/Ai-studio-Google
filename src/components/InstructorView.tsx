/**
 * Instructor dashboard: every enrolled student from Supabase — enrollments,
 * onboarding intake + signed agreements status, and portal progress.
 * Gated by an instructor passcode checked server-side (Netlify function).
 */
import React, { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';

interface Enrollment {
  id: string;
  created_at: string;
  confirmation_code: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  course: string | null;
  tuition: string | null;
  experience_level: string | null;
}

interface Onboarding {
  id: string;
  created_at: string;
  full_name: string;
  login_email: string;
  phone: string | null;
  shop_employer: string | null;
  years_experience: string | null;
  course: string | null;
  target_tests: string | null;
  terms_of_service_signature: string | null;
  eula_signature: string | null;
  privacy_policy_signature: string | null;
  return_policy_signature: string | null;
}

interface Progress {
  email: string;
  completed_lessons: string[];
  mock_attempts: Array<{ examId: string; score: number; total: number; passed: boolean; date: string }>;
  updated_at: string;
}

interface TutorBookingRow {
  id: string;
  student_name: string;
  student_email: string;
  tutor_name: string;
  session_type: string;
  duration_minutes: number;
  starts_at: string;
  topic: string | null;
  status: string;
}

interface InstructorData {
  enrollments: Enrollment[];
  onboarding: Onboarding[];
  progress: Progress[];
  bookings?: TutorBookingRow[];
}

const CODE_KEY = 'pp_instructor_code';

export function InstructorView({
  totalLessons,
  onBack,
}: {
  totalLessons: number;
  onBack: () => void;
}) {
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(CODE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [entered, setEntered] = useState('');
  const [data, setData] = useState<InstructorData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(withCode: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/.netlify/functions/instructor-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: withCode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Request failed (${res.status})`);
      }
      setData(json as InstructorData);
      try {
        localStorage.setItem(CODE_KEY, withCode);
      } catch {
        /* ignore */
      }
      setCode(withCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load instructor data.');
      setData(null);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (code) void load(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progressByEmail = new Map((data?.progress || []).map((p) => [p.email.toLowerCase(), p]));
  const onboardingByEmail = new Map(
    (data?.onboarding || []).map((o) => [o.login_email.toLowerCase(), o])
  );
  // Unified roster: anyone who enrolled OR completed onboarding, so students
  // from before the database existed still show up.
  const students: Array<{ email: string; enrollment?: Enrollment; onboarding?: Onboarding }> = [];
  const seenEmails = new Set<string>();
  for (const e of data?.enrollments || []) {
    const key = e.email.toLowerCase();
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);
    students.push({ email: e.email, enrollment: e, onboarding: onboardingByEmail.get(key) });
  }
  for (const o of data?.onboarding || []) {
    const key = o.login_email.toLowerCase();
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);
    students.push({ email: o.login_email, onboarding: o });
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4"
      >
        <ChevronLeft className="w-4 h-4" /> Back to dashboard
      </button>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Instructor View</h1>
      <p className="text-sm text-slate-600 mt-2 max-w-2xl">
        Every enrolled student from the database — enrollment, intake details, signed
        agreements, and course progress.
      </p>

      {!data && (
        <form
          className="mt-8 max-w-sm space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void load(entered.trim());
          }}
        >
          <label htmlFor="instructor-code" className="block text-xs font-semibold text-slate-700">
            Instructor Code
          </label>
          <input
            id="instructor-code"
            type="password"
            value={entered}
            onChange={(e) => setEntered(e.target.value)}
            placeholder="Enter your instructor code"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
          />
          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !entered.trim()}
            className="w-full py-2.5 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Loading…' : 'View Students'}
          </button>
        </form>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
            {[
              { label: 'Enrollments', value: data.enrollments.length },
              { label: 'Onboarding packets', value: data.onboarding.length },
              { label: 'Students with progress', value: data.progress.length },
              {
                label: 'Signed all 4 agreements',
                value: data.onboarding.filter(
                  (o) =>
                    o.terms_of_service_signature &&
                    o.eula_signature &&
                    o.privacy_policy_signature &&
                    o.return_policy_signature
                ).length,
              },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-xs text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          <h2 className="font-display text-2xl font-bold text-slate-900 mt-10 mb-4">
            Enrolled students
          </h2>
          {students.length === 0 ? (
            <p className="text-sm text-slate-600">No students yet.</p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {students.map(({ email, enrollment: enr, onboarding: ob }) => {
                const e = enr || {
                  id: email,
                  created_at: ob?.created_at || '',
                  confirmation_code: null,
                  full_name: ob?.full_name || email,
                  email,
                  phone: ob?.phone || null,
                  course: ob?.course || null,
                  tuition: null,
                  experience_level: ob?.years_experience || null,
                };
                const prog = progressByEmail.get(email.toLowerCase());
                const attempts = prog?.mock_attempts || [];
                const best =
                  attempts.length > 0
                    ? Math.max(...attempts.map((a) => Math.round((a.score / a.total) * 100)))
                    : null;
                const signedAll = Boolean(
                  ob?.terms_of_service_signature &&
                    ob?.eula_signature &&
                    ob?.privacy_policy_signature &&
                    ob?.return_policy_signature
                );
                return (
                  <div key={e.id} className="px-5 py-4 border-b border-slate-100 last:border-b-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{e.full_name}</p>
                        <p className="text-xs text-slate-500">
                          {e.email}
                          {e.phone ? ` · ${e.phone}` : ''} · enrolled{' '}
                          {new Date(e.created_at).toLocaleDateString()}
                          {e.confirmation_code ? ` · ${e.confirmation_code}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          signedAll
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {signedAll ? 'Agreements signed' : 'Agreements pending'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2">
                      {e.course || 'Course not specified'}
                      {e.tuition ? ` · ${e.tuition}` : ''}
                      {ob?.shop_employer ? ` · ${ob.shop_employer}` : ''}
                      {ob?.target_tests ? ` · targeting ${ob.target_tests}` : ''}
                    </p>
                    <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                      {(prog?.completed_lessons || []).length}/{totalLessons} lessons ·{' '}
                      {attempts.length} mock attempt{attempts.length === 1 ? '' : 's'}
                      {best !== null ? ` · best ${best}%` : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <h2 className="font-display text-2xl font-bold text-slate-900 mt-10 mb-4">
            Tutor bookings
          </h2>
          {(data.bookings || []).filter((b) => b.status === 'booked').length === 0 ? (
            <p className="text-sm text-slate-600">No tutor sessions booked yet.</p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {(data.bookings || [])
                .filter((b) => b.status === 'booked')
                .map((b) => (
                  <div key={b.id} className="px-5 py-4 border-b border-slate-100 last:border-b-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">
                        {b.student_name} with {b.tutor_name}
                      </p>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                        {b.session_type === 'initial_phone'
                          ? 'Initial Phone Call — Onboarding & Assessment'
                          : 'Video Tutoring Session'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(b.starts_at).toLocaleString('en-US', {
                        timeZone: 'America/New_York',
                        dateStyle: 'full',
                        timeStyle: 'short',
                      })}{' '}
                      ET · {b.duration_minutes} minutes · {b.student_email}
                      {b.topic ? ` · ${b.topic}` : ''}
                    </p>
                  </div>
                ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => void load(code)}
            disabled={busy}
            className="mt-6 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Refreshing…' : 'Refresh'}
          </button>
        </>
      )}
    </div>
  );
}
