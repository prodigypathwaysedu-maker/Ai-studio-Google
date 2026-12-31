/**
 * Supabase backend (PostgREST) — enrollments, onboarding packets, and
 * student progress. Uses the public anon key; Row Level Security in
 * Supabase restricts what it can do (insert submissions, upsert progress;
 * submissions are readable only from the Supabase dashboard).
 * Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Netlify env vars.
 * All calls are best-effort: failures never block the student.
 */

const SUPABASE_URL = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://yygvyhxeooerxotgdaoo.supabase.co'
).replace(/\/$/, '');
// Publishable (anon) key — designed to be public; RLS protects the data.
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'sb_publishable_-7vHvyjh3aSmEXnyTEWGSw_rWfBJSqE';

export function supabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

async function insertRow(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY as string,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function saveEnrollment(row: {
  confirmation_code: string;
  full_name: string;
  email: string;
  phone: string;
  course: string;
  tuition: string;
  experience_level: string;
}): Promise<boolean> {
  return insertRow('enrollments', row);
}

export function saveOnboarding(row: Record<string, unknown>): Promise<boolean> {
  return insertRow('student_onboarding', row);
}

export async function saveProgress(
  email: string,
  completedLessons: string[],
  mockAttempts: unknown[]
): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/student_progress?on_conflict=email`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY as string,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal,resolution=merge-duplicates',
      },
      body: JSON.stringify({
        email,
        completed_lessons: completedLessons,
        mock_attempts: mockAttempts,
        updated_at: new Date().toISOString(),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadProgress(
  email: string
): Promise<{ completed_lessons: string[]; mock_attempts: unknown[] } | null> {
  if (!supabaseConfigured()) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/student_progress?email=eq.${encodeURIComponent(email)}&select=completed_lessons,mock_attempts`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY as string,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      completed_lessons: string[];
      mock_attempts: unknown[];
    }>;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export function recordLogin(email: string): Promise<boolean> {
  return insertRow('login_activity', { email: email.trim().toLowerCase() });
}
