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

interface StudentMeta {
  email: string;
  status: string | null;
  assigned_tutor: string | null;
  tags: string | null;
}

interface InstructorData {
  enrollments: Enrollment[];
  onboarding: Onboarding[];
  progress: Progress[];
  bookings?: TutorBookingRow[];
  meta?: StudentMeta[];
  logins?: Array<{ email: string; logged_in_at: string }>;
}

const STATUSES = ['New', 'Onboarding Done', 'Active', 'Completed', 'Paused'];
const TUTOR_NAMES = ['Adrian Linton', 'Andrew Schraeder', 'Michael Poiresta', 'Kirk Lindell'];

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
  const [filter, setFilter] = useState('all');
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<string | null>(null);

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

  const metaByEmail = new Map((data?.meta || []).map((m) => [m.email.toLowerCase(), m]));

  async function saveMeta(email: string, patch: Partial<StudentMeta>) {
    const current = metaByEmail.get(email.toLowerCase());
    const next: StudentMeta = {
      email: email.toLowerCase(),
      status: current?.status || null,
      assigned_tutor: current?.assigned_tutor || null,
      tags: current?.tags || null,
      ...patch,
    };
    // Optimistic update
    setData((d) =>
      d
        ? {
            ...d,
            meta: [...(d.meta || []).filter((m) => m.email.toLowerCase() !== next.email), next],
          }
        : d
    );
    try {
      await fetch('/.netlify/functions/instructor-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, action: 'update_meta', ...next }),
      });
    } catch {
      /* refresh will reconcile */
    }
  }

  const courseOf = (st: (typeof students)[number]) =>
    st.enrollment?.course || st.onboarding?.course || 'No course';
  const courses = Array.from(new Set(students.map(courseOf))).sort();
  const allTags = Array.from(
    new Set(
      (data?.meta || []).flatMap((m) =>
        (m.tags || '').split(',').map((t) => t.trim()).filter(Boolean)
      )
    )
  ).sort();

  const visibleStudents = students.filter((st) => {
    if (filter === 'all') return true;
    const meta = metaByEmail.get(st.email.toLowerCase());
    if (filter.startsWith('course:')) return courseOf(st) === filter.slice(7);
    if (filter.startsWith('status:')) return (meta?.status || 'New') === filter.slice(7);
    if (filter.startsWith('tutor:')) return meta?.assigned_tutor === filter.slice(6);
    if (filter.startsWith('tag:')) {
      return (meta?.tags || '')
        .split(',')
        .map((t) => t.trim())
        .includes(filter.slice(4));
    }
    return true;
  });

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
          <div className="flex flex-wrap items-center justify-between gap-3 mt-10 mb-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Enrolled students ({visibleStudents.length})
            </h2>
            <select
              aria-label="Filter students by category"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
            >
              <option value="all">All students</option>
              <optgroup label="By course / track">
                {courses.map((c) => (
                  <option key={c} value={`course:${c}`}>{c}</option>
                ))}
              </optgroup>
              <optgroup label="By status">
                {STATUSES.map((st) => (
                  <option key={st} value={`status:${st}`}>{st}</option>
                ))}
              </optgroup>
              <optgroup label="By assigned tutor">
                {TUTOR_NAMES.map((t) => (
                  <option key={t} value={`tutor:${t}`}>{t}</option>
                ))}
              </optgroup>
              {allTags.length > 0 && (
                <optgroup label="By tag">
                  {allTags.map((t) => (
                    <option key={t} value={`tag:${t}`}>{t}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          {visibleStudents.length === 0 ? (
            <p className="text-sm text-slate-600">No students yet.</p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {visibleStudents.map(({ email, enrollment: enr, onboarding: ob }) => {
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
                        <button
                          type="button"
                          onClick={() => setExpanded(expanded === email ? null : email)}
                          className="text-sm font-semibold text-blue-900 hover:underline cursor-pointer text-left"
                        >
                          {e.full_name} {expanded === email ? '▾' : '▸'}
                        </button>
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
                    {(() => {
                      const meta = metaByEmail.get(email.toLowerCase());
                      const selectCls =
                        'px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900';
                      return (
                        <div className="flex flex-wrap gap-2 mt-3">
                          <select
                            aria-label={`Status for ${e.full_name}`}
                            className={selectCls}
                            value={meta?.status || 'New'}
                            onChange={(ev) => void saveMeta(email, { status: ev.target.value })}
                          >
                            {STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                          <select
                            aria-label={`Assigned tutor for ${e.full_name}`}
                            className={selectCls}
                            value={meta?.assigned_tutor || ''}
                            onChange={(ev) =>
                              void saveMeta(email, { assigned_tutor: ev.target.value || null })
                            }
                          >
                            <option value="">No tutor assigned</option>
                            {TUTOR_NAMES.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <input
                            aria-label={`Tags for ${e.full_name}`}
                            className={`${selectCls} w-44`}
                            placeholder="Tags (comma separated)"
                            value={tagDrafts[email] ?? meta?.tags ?? ''}
                            onChange={(ev) =>
                              setTagDrafts((d) => ({ ...d, [email]: ev.target.value }))
                            }
                            onBlur={(ev) => void saveMeta(email, { tags: ev.target.value.trim() || null })}
                          />
                        </div>
                      );
                    })()}
                    {expanded === email && (() => {
                      const studentBookings = (data.bookings || [])
                        .filter((b) => b.student_email.toLowerCase() === email.toLowerCase())
                        .sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at));
                      const studentLogins = (data.logins || [])
                        .filter((l) => l.email.toLowerCase() === email.toLowerCase())
                        .slice(0, 20);
                      const started = enr?.created_at || ob?.created_at;
                      const fmt = (iso: string) =>
                        new Date(iso).toLocaleString('en-US', {
                          timeZone: 'America/New_York',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }) + ' ET';
                      const sectionCls = 'text-xs font-bold text-slate-900 mt-4 mb-1.5';
                      const lineCls = 'text-xs text-slate-600';
                      return (
                        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                          <p className={sectionCls}>Course progress</p>
                          <p className={lineCls}>
                            {e.course || 'Course not specified'} ·{' '}
                            {(prog?.completed_lessons || []).length} of {totalLessons} lessons
                            complete (
                            {Math.round(
                              ((prog?.completed_lessons || []).length / Math.max(totalLessons, 1)) * 100
                            )}
                            %)
                          </p>
                          <p className={lineCls}>
                            Started course: {started ? fmt(started) : 'Not recorded'}
                          </p>
                          {ob && (
                            <p className={lineCls}>
                              {ob.shop_employer ? `Shop: ${ob.shop_employer} · ` : ''}
                              {ob.years_experience ? `${ob.years_experience} · ` : ''}
                              {ob.target_tests ? `Targeting: ${ob.target_tests}` : ''}
                            </p>
                          )}

                          <p className={sectionCls}>Login activity</p>
                          {studentLogins.length === 0 ? (
                            <p className={lineCls}>No logins recorded yet (tracking started Dec 30, 2026).</p>
                          ) : (
                            <>
                              <p className={lineCls}>
                                {studentLogins.length} recent login{studentLogins.length === 1 ? '' : 's'} · last{' '}
                                {fmt(studentLogins[0].logged_in_at)}
                              </p>
                              {studentLogins.slice(0, 5).map((l, i) => (
                                <p key={i} className={lineCls}>· {fmt(l.logged_in_at)}</p>
                              ))}
                            </>
                          )}

                          <p className={sectionCls}>Tutor sessions (past & upcoming)</p>
                          {studentBookings.length === 0 ? (
                            <p className={lineCls}>No tutor sessions booked.</p>
                          ) : (
                            studentBookings.map((b) => (
                              <p key={b.id} className={lineCls}>
                                · {fmt(b.starts_at)} —{' '}
                                {b.session_type === 'initial_phone'
                                  ? 'Initial Phone Call (Onboarding & Assessment)'
                                  : 'Video Tutoring Session'}{' '}
                                with {b.tutor_name}, {b.duration_minutes} min
                                {b.status === 'cancelled' ? ' (cancelled)' : ''}
                                {b.topic ? ` · ${b.topic}` : ''}
                              </p>
                            ))
                          )}

                          <p className={sectionCls}>Mock exam history</p>
                          {attempts.length === 0 ? (
                            <p className={lineCls}>No mock exams taken yet.</p>
                          ) : (
                            [...attempts]
                              .sort((a, b) => +new Date(b.date) - +new Date(a.date))
                              .map((a, i) => (
                                <p key={i} className={lineCls}>
                                  · {fmt(a.date)} — {a.examId}: {a.score}/{a.total} (
                                  {Math.round((a.score / a.total) * 100)}%){' '}
                                  {a.passed ? '· Passed' : '· Not passed'}
                                </p>
                              ))
                          )}
                        </div>
                      );
                    })()}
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
